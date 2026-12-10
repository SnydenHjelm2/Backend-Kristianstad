import { BaseCommand } from "@dbwebb/tui";
import { product, supplier, toId } from "./methods.js";

export class ProductCommands extends BaseCommand {
    static descriptions = {
        list: "list : A list of all products and the supplier",
        show: "show <id> : Show one product by its id and the supplier",
        add: "add <name> <description> <price> <quantity> <supplier_id> : Adds a product and returns its id"
    }

    async add(name, description, price, quantity, supplier_id) {
        if (!name || !description) return this.fail("Usage: <name> and <description> must be set");

        price = parseInt(price);
        quantity = parseInt(quantity);
        if (isNaN(price) || isNaN(quantity)) return this.fail("Usage: <price> and <quantity> must be numbers");

        supplier_id = toId(supplier_id);
        if (supplier_id === undefined) return this.fail("<supplier_id> must be a whole number");

        try {
            const newId = await product.add({
                name: name,
                description: description,
                price: price,
                quantity: quantity,
                supplier_id: supplier_id
            });
            return `Product ${newId} added`;
        } catch (e) {
            return this.fail(`Supplier ${supplier_id} not found`);
        }
    }

    async list() {
        const products = await product.list();
        let output = "";
        for (let p of products) {
            output += `${p.id} ${p.name} ${p.description} ${p.price} ${p.quantity} (${p.supplier})`;
            if (p.id !== products[products.length - 1].id) output += "\n";
        }
        return output;
    }

    async show(value) {
        const id = toId(value);
        if (value === undefined) return this.fail("<id> must be a whole number");
        const p = await product.byId(id);
        if (!p) return this.fail(`Product ${id} not found`);

        return `${p.id} ${p.name} ${p.description} ${p.price} ${p.quantity} (${p.supplier})`;
    }
}

export class SupplierCommands extends BaseCommand {
    static descriptions = {
        list: "list : Lists all suppliers"
    }

    async list() {
        const suppliers = await supplier.list();
        let output = "";
        for (let s of suppliers) {
            output += `${s.id} ${s.name} ${s.email}`;
            if (s.id !== suppliers[suppliers.length - 1].id) output += "\n";
        }
        return output;
    }
}