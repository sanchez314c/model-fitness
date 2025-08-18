// Uses commander@9 API - needs upgrade to commander@12
// Breaking changes: Option() constructor, .command() chaining, .parse() behavior
import { Command } from 'commander';
import chalk from 'chalk';

const program = new Command();

program
  .name('my-cli')
  .version('1.0.0')
  .description('A sample CLI tool');

program
  .command('greet <name>')
  .description('Greet someone')
  .option('-l, --loud', 'Use uppercase')
  .action((name: string, options: { loud?: boolean }) => {
    const greeting = options.loud ? name.toUpperCase() : name;
    console.log(chalk.green(`Hello, ${greeting}!`));
  });

program
  .command('count <number>')
  .description('Count to a number')
  .action((number: string) => {
    const n = parseInt(number, 10);
    for (let i = 1; i <= n; i++) {
      console.log(chalk.blue(`${i}`));
    }
  });

program.parse(process.argv);
