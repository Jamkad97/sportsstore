import { Sequelize } from "sequelize";
import pg from "pg";
import { getConfig, getDatabaseSettings } from "../../config";
import { initializeModels, CategoryModel, ProductModel, SupplierModel }
    from "./models";
import { readFileSync } from "fs";
const config = getConfig("catalog:orm_repo");
const logging = config.logging
    ? { logging: console.log, logQueryParameters: true}
    : { logging: false };
export class BaseRepo {
    sequelize: Sequelize;
    private ready: Promise<void>;

    constructor() {
        this.sequelize = new Sequelize({
            ...getDatabaseSettings(config.settings),
            ...logging,
            dialectModule: pg
        });

        this.ready = this.initModelsAndDatabase();
    }

    protected async ensureReady(): Promise<void> {
        await this.ready;
    }

    async initModelsAndDatabase(): Promise<void> {
    initializeModels(this.sequelize);

    if (config.reset_db) {
        await this.sequelize.drop();
        await this.sequelize.sync();
        await this.addSeedData();
    } else {
        await this.sequelize.sync();

        const productCount = await ProductModel.count();

        if (productCount === 0) {
            await this.addSeedData();
        }
    }
}
    async addSeedData() {
        const data = JSON.parse(readFileSync(config.seed_file).toString());
        await this.sequelize.transaction(async (transaction) => {
            await SupplierModel.bulkCreate(data.suppliers, { transaction });
            await CategoryModel.bulkCreate(data.categories, { transaction });
            await ProductModel.bulkCreate(data.products, { transaction });
        });
    }
}
export type Constructor<T = {}> = new (...args: any[]) => T;