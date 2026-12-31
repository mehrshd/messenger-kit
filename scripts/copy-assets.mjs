
import { copyFileSync, mkdirSync } from "node:fs";

const source = "src/config";
const destination = "dist/server/src/config";

mkdirSync(destination, { recursive: true });

for (const file of [
    "project-public.pem",
    "project-signature.json"
]) {
    copyFileSync(
        `${source}/${file}`,
        `${destination}/${file}`
    );
}

console.log("Project identity assets copied.");