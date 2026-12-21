export async function loadSQL(file: string) {
    return Bun.file(`src/queries/${file}`).text()
}
