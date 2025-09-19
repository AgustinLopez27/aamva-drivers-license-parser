import { readFileSync } from "node:fs";
import { parseAamva } from "../src/index.js";

const text = readFileSync("examples/sample-barcode.txt", "utf8");
const result = parseAamva(text);
console.log(result);
