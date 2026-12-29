// The Copyright page: shows LICENSE.md, the one copy of its words. Knows only the Markdown
// that file uses: headings, paragraphs, a table, **bold**, [links](…) and <addresses>.

function licenseText(text) {
  return text.split(/(\*\*.+?\*\*|\[[^\]]+\]\(https:[^)]+\)|<https:[^>]+>)/).filter(Boolean).map((part) => {
    if (part.startsWith('**')) {
      const bold = document.createElement('strong');
      bold.append(...licenseText(part.slice(2, -2)));
      return bold;
    }
    const [, name, address] = /^\[([^\]]+)\]\((.+)\)$/.exec(part) ?? (part.startsWith('<https:') ? [part, part.slice(1, -1), part.slice(1, -1)] : []);
    return address ? Object.assign(document.createElement('a'), { href: address, textContent: name, target: '_blank', rel: 'noopener' }) : part;
  });
}

function licenseElement(tag, children) {
  const element = document.createElement(tag);
  element.append(...children);
  return element;
}

function licenseBlock(block) {
  if (block.startsWith('## ')) return licenseElement('h3', licenseText(block.slice(3)));
  if (!block.startsWith('|')) return licenseElement('p', licenseText(block.replace(/\n/g, ' ')));
  const [head, , ...rows] = block.split('\n').map((line) => line.slice(1, -1).split('|').map((cell) => cell.trim()));
  const row = (tag) => (cells) => licenseElement('tr', cells.map((cell) => licenseElement(tag, licenseText(cell))));
  const box = licenseElement('div', [licenseElement('table', [
    licenseElement('thead', [row('th')(head)]),
    licenseElement('tbody', rows.map(row('td'))),
  ])]);
  box.className = 'table-responsive';
  return box;
}

async function showLicense() {
  const license = document.getElementById('license');
  try {
    const response = await fetch('LICENSE.md', { cache: 'no-cache' });
    if (!response.ok) throw new Error(`LICENSE.md returned ${response.status}`);
    const text = (await response.text()).replace(/\r\n/g, '\n').trim();
    license.replaceChildren(...text.split(/\n{2,}/).map(licenseBlock));
  } catch (err) {
    console.error('Copyright:', err);
    license.textContent = 'The license could not be loaded. Please try again.';
  }
  Motion.enterPage();
}

showLicense();
