// Writes src/data/vocabulary.gen.ts from src/data/vocabulary.yaml. tests/unit/vocabulary.test.ts
// fails while the two disagree.
import { writeFileSync } from "node:fs";
import { GENERATED_FILE, readVocabulary, renderGenerated } from "../src/data/vocabulary.ts";

writeFileSync(GENERATED_FILE, renderGenerated(readVocabulary()));
console.log(`wrote ${GENERATED_FILE}`);
