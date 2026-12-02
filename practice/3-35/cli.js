import os from "node:os";
import path from "node:path";
import { CommandRegistry, TuiShell } from "@dbwebb/tui";
import { DirectorCommands } from "./commands/director.js";
import { FilmCommands } from "./commands/film.js";

const registry = new CommandRegistry();
registry.register("director", new DirectorCommands());
registry.register("film", new FilmCommands());

new TuiShell(registry, {
    welcomeMessage: "The film database",
    historyFile: path.join(os.homedir(), ".dbwtui", "film_history")
}).start();