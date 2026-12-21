const readline = require('node:readline');

function askLine(question) {
  const prompt = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  return new Promise((resolve) => {
    prompt.question(question, (answer) => {
      prompt.close();
      resolve(answer.trim());
    });
  });
}

function askHidden(question) {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    return Promise.reject(new Error('Lance cette commande dans un terminal interactif.'));
  }

  const input = process.stdin;
  const output = process.stdout;
  const originalRawMode = input.isRaw;

  return new Promise((resolve, reject) => {
    let value = '';

    const cleanup = () => {
      input.off('data', onData);
      input.setRawMode(originalRawMode);
      input.pause();
    };

    const onData = (buffer) => {
      for (const character of buffer.toString('utf8')) {
        if (character === '\u0003') {
          cleanup();
          output.write('\n');
          reject(new Error('Opération annulée.'));
          return;
        }
        if (character === '\r' || character === '\n') {
          cleanup();
          output.write('\n');
          resolve(value);
          return;
        }
        if (character === '\u007f' || character === '\b') {
          value = Array.from(value).slice(0, -1).join('');
        } else if (character >= ' ') {
          value += character;
        }
      }
    };

    output.write(question);
    input.setRawMode(true);
    input.resume();
    input.on('data', onData);
  });
}

module.exports = { askLine, askHidden };
