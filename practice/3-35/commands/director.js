import { BaseCommand } from "@dbwebb/tui";
import {getDirectors} from "../../3-30/film.js";

export class DirectorCommands extends BaseCommand {
    static descriptions = {
        list: "list All Directors"
    }

    async list() {
        const directors = await getDirectors();
        let output = "";
        for (let director of directors) {
            output += `${director.id} ${director.name}, ${director.country}`;
            if (director.id !== directors[directors.length - 1].id) output += "\n";
        }
        return output;
    }
}