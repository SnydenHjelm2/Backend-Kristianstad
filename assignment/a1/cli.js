import os from "node:os";
import path from "node:path";
import { CommandRegistry, TuiShell } from "@dbwebb/tui";
import { ProductCommands, SupplierCommands } from "./src/commands.js";

const registry = new CommandRegistry();
registry.register("product", new ProductCommands());
registry.register("supplier", new SupplierCommands());

new TuiShell(registry, {
    welcomeMessage: "The a1 database",
    historyFile: path.join(os.homedir(), ".dbtui", "a1_history")
}).start();