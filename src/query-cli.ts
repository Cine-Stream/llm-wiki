import { queryWiki } from "./query.js";

const question = process.argv.slice(2).join(" ");
if (!question) {
  console.error('Uso: npm run query -- "Sua pergunta"');
  process.exitCode = 1;
} else {
  queryWiki(question).then((answer) => {
    console.log(`\n${answer.answer}\n`);
    console.log("Páginas:");
    for (const page of answer.pages) console.log(`- ${page.title} (/page/${page.id})`);
    console.log("\nFontes:");
    for (const source of answer.sources) console.log(`- ${source.title} (${source.resource})`);
    if (answer.gaps.length) {
      console.log("\nLacunas:");
      for (const gap of answer.gaps) console.log(`- ${gap}`);
    }
  }).catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
