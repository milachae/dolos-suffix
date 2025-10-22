import {textToNumbers, textToTokens} from "./src/lib/codeToNumbers.js";
import {SuffixTree} from "./src/lib/suffixTree.js";
import {readDir} from "./src/lib/reader.js";
import Parser, {Language} from "tree-sitter";
import Python from "tree-sitter-python";
import Java from "tree-sitter-java";
import C from "tree-sitter-c";

import {Command, Option} from "commander";
import {writeData} from "./src/lib/writer.js";
import {HashFilter} from "./src/lib/hashing/hashFilter.js";
import {WinnowFilter} from "./src/lib/hashing/winnowFilter.js";

const program = new Command();

program
    .argument(
       "<path>",
       "Path to the directory with all the input file(s) for the analysis."
    )
    .addOption(
       new Option("-l, --language <language>", "Programming language used in the submitted files.")
           .choices(['java', 'py', 'c']).makeOptionMandatory(true)
    )
    .option(
        "-m, --min-maximal-pair-length <integer>",
        "The minimal length of a maximal pair.",
        x => parseInt(x),
        1
    )
    .option(
        "-o, --output-destination <path>",
        "Directory path to save the output report.",
        "out/"
    )
    .action((path, options) => run(path, { ...options , ...program.opts() }))
   .parse(process.argv)


function run(path: string, options: any) {
   const parser = new Parser();
   const hashFilter = new WinnowFilter(23,17);

   const LANGUAGEMAP: {[key: string]: Language} = {
      "java": Java as Language,
      "py": Python as Language,
      "c": C as Language,
   }

   parser.setLanguage(LANGUAGEMAP[options.language]);

   const [files, content] = readDir(path, options.language);
   const codes = content.map(t => textToTokens(parser, t));
   const codes2: number[][] = []

   for (const tokens of codes) {
       const c = [];
       for (const { data, hash, start, stop  } of hashFilter.fingerprints(tokens)) {
           c.push(hash);
       }
       codes2.push(c);
   }

   const suffixTree = new SuffixTree(codes2, {minMaximalPairLength: options.minMaximalPairLength});
   const [l, s] = suffixTree.analyse();

    writeData(files, l, s, options.outputDestination);
}
