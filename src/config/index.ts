import { readFileSync } from "fs";
import { getEnvironment, Env } from "./environment";
import { merge } from "./merge";
import { config as dotenvconfig } from "dotenv";
const pg = require("pg");
const file = process.env.SERVER_CONFIG ?? "server.config.json"
const data = JSON.parse(readFileSync(file).toString());
dotenvconfig({
    path: getEnvironment().toString() + ".env"
});
try {
    const envFile = getEnvironment().toString() + "." + file;
    const envData = JSON.parse(readFileSync(envFile).toString());
    merge(data, envData);
} catch {
    // do nothing - file doesn't exist or isn't readable
}
const appUrl = process.env.APP_URL?.replace(/\/+$/, "");
if (process.env.AUTH_REDIRECT_URL || appUrl) {
    data.auth ??= {};
    data.auth.openauth ??= {};
    data.auth.openauth.redirectionUrl =
        process.env.AUTH_REDIRECT_URL || `${appUrl}/signin-google`;
}
if (process.env.ADMIN_AUTH_REDIRECT_URL || appUrl) {
    data.admin ??= {};
    data.admin.openauth ??= {};
    data.admin.openauth.redirectionUrl =
        process.env.ADMIN_AUTH_REDIRECT_URL || `${appUrl}/auth-signin-google`;
}
export const getConfig = (path: string, defaultVal: any = undefined) : any => {
    const paths = path.split(":");
    let val = data;
    paths.forEach(p => val = val[p]);
    return val ?? defaultVal;
}
export const getSecret = (name: string) => {
    const secret = process.env[name];
    if(secret === undefined) {
        throw new Error(`Missing environment variable: ${name}`);
    }
    return secret;
}
export const getDatabaseSettings = (
    settings: Record<string, any> = {}
) => {
    if (settings.dialect === "sqlite") {
        return { ...settings };
    }

    const host = process.env.DB_HOST || process.env.PGHOST;
    const database = process.env.DB_DATABASE || process.env.PGDATABASE;
    const portValue = process.env.DB_PORT || process.env.PGPORT || "5432";
    const username = process.env.DB_USERNAME || process.env.PGUSER;
    const password = process.env.DB_PASSWORD || process.env.PGPASSWORD;
    const useSSL = (process.env.DB_SSL || "true") === "true";

    if (!host || !database || !username || !password) {
        throw new Error("Missing PostgreSQL environment variables");
    }

    const port = Number(portValue);

    if (Number.isNaN(port)) {
        throw new Error("Database port must be a number");
    }

    return {
        ...settings,
        host,
        database,
        port,
        username,
        password,
        dialectOptions: {
            ...settings.dialectOptions,
            ssl: useSSL
                ? {
                      require: true,
                      rejectUnauthorized: false
                  }
                : false
        }
    };
};

export { getEnvironment, Env };