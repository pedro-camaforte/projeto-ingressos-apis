export function slugify(text: string): string {
  return text
    .normalize('NFD')                // separa a letra do acento: "ã" vira "a" + "~"
    .replace(/[̀-ͯ]/g, '')             // remove os acentos
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')    // remove o que não é letra, número, espaço ou hífen
    .replace(/[\s-]+/g, '-')         // espaços (e hífens repetidos) viram um hífen só
    .replace(/^-|-$/g, '')           // tira hífen do começo e do fim
}
