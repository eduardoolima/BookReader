# BookReader

**🇧🇷 Português** | [🇺🇸 English](#english)

---

# 🇧🇷 Português

**Uma extensão de navegador para proporcionar uma experiência de leitura de PDFs mais confortável, organizada e personalizável.**

O **BookReader** é um projeto desenvolvido para melhorar a experiência de leitura de livros em PDF diretamente no navegador. Com uma interface simples e intuitiva, oferece diferentes formas de visualizar documentos, personalizar a aparência das páginas e continuar a leitura de onde parou.

## ✨ Funcionalidades

- **Biblioteca de documentos:** armazena múltiplos arquivos PDF localmente.
- **Progresso de leitura:** salva automaticamente a última página, o nível de zoom e o modo de visualização de cada documento.
- **Modo página:** leitura tradicional, com navegação individual entre páginas.
- **Modo livro:** visualização com efeito de virada de páginas, proporcionando uma experiência semelhante à leitura de um livro físico.
- **Temas da interface:** alternância entre modo claro e escuro.
- **Aparência personalizada do PDF:** opções Original, Sépia e Escuro, independentes do tema da interface.
- **Controles de zoom:** ampliação, redução e ajustes para largura, altura ou página inteira.
- **Tela cheia:** aproveitamento máximo da área disponível para leitura.
- **Navegação rápida:** acesso à primeira e última página, navegação entre páginas e avanço ou retrocesso de dez páginas.
- **Atalhos de teclado:** navegação e controle de zoom sem precisar utilizar o mouse.

## 🖥️ Tecnologias utilizadas

| Tecnologia | Finalidade |
|---|---|
| JavaScript (ES Modules) | Lógica e funcionalidades |
| HTML5 | Estrutura da interface |
| CSS3 | Estilização e temas |
| PDF.js | Carregamento e renderização de PDFs |
| PageFlip | Efeito de virada de páginas |
| IndexedDB | Armazenamento local dos documentos e progresso |
| WebExtension API | Integração com o navegador |
| Vite | Build e empacotamento |
| Bootstrap Icons | Ícones da interface |

## 📖 Modos de leitura

### Modo página

Leitura tradicional com controles de navegação, zoom e ajustes de visualização.

### Modo livro

Visualização em formato de livro, com efeito de virada de páginas.

## 🎨 Personalização

O BookReader permite personalizar tanto a interface quanto a aparência do próprio documento PDF.

**Temas da interface:**
- Claro
- Escuro

**Temas do documento:**
- Original
- Sépia
- Escuro

As duas configurações funcionam de maneira independente.

## 🚀 Instalação e desenvolvimento

### Pré-requisitos

- [Node.js](https://nodejs.org/)
- npm
- Navegador compatível com extensões WebExtension

### Clonar o repositório

```bash
git clone https://github.com/eduardoolima/BookReader.git
cd BookReader
```

### Instalar dependências

```bash
npm install
```

### Executar em desenvolvimento

```bash
npm run dev
```

### Gerar a versão de produção

```bash
npm run build
```

O resultado será gerado no diretório `dist/`.

### Carregar a extensão no navegador

**Google Chrome / Microsoft Edge**

1. Execute `npm run build`.
2. Acesse `chrome://extensions/` ou `edge://extensions/`.
3. Ative o modo do desenvolvedor.
4. Clique em **Carregar sem compactação**.
5. Selecione a pasta `dist/`.

## 💾 Armazenamento e privacidade

O BookReader utiliza armazenamento local do navegador para guardar os documentos e as preferências de leitura.

- Os documentos são armazenados utilizando IndexedDB.
- O progresso de leitura é salvo individualmente por documento.
- As preferências de aparência são armazenadas localmente.
- Os arquivos PDF originais não são modificados.

## 🛠️ Status do projeto

**Em desenvolvimento.**

O BookReader está em evolução, com foco em desempenho, usabilidade e suporte a documentos extensos.

Um dos principais objetivos é oferecer uma experiência fluida mesmo na leitura de livros com centenas ou mais de mil páginas, evitando a renderização desnecessária de todo o documento de uma só vez.

## 📌 Próximos passos

Possíveis funcionalidades para futuras versões:

- Biblioteca visual para gerenciamento dos documentos.
- Pesquisa de texto dentro dos PDFs.
- Marcadores e favoritos.
- Anotações durante a leitura.
- Mais opções de personalização.
- Melhorias de desempenho e otimização de memória.

## 📄 Licença

Este projeto está licenciado sob os termos da **Apache License 2.0**.

Você pode utilizar, modificar e distribuir o software, inclusive para fins comerciais, respeitando as condições estabelecidas pela licença.

Consulte o arquivo [LICENSE](./LICENSE) para obter os termos completos.

---

# 🇺🇸 English {#english}

**A browser extension designed to provide a more comfortable, organized, and customizable PDF reading experience.**

**BookReader** is a project created to improve the experience of reading PDF books directly in the browser. With a simple and intuitive interface, it offers different ways to view documents, customize page appearance, and resume reading right where you left off.

## ✨ Features

- **Document library:** store multiple PDF files locally.
- **Reading progress:** automatically saves the last page, zoom level, and viewing mode for each document.
- **Page mode:** traditional reading experience with individual page navigation.
- **Book mode:** page-flipping effect that provides an experience similar to reading a physical book.
- **Interface themes:** switch between light and dark modes.
- **PDF appearance customization:** Original, Sepia, and Dark options, independent of the interface theme.
- **Zoom controls:** zoom in, zoom out, and fit to width, height, or page.
- **Fullscreen mode:** maximize the available reading area.
- **Quick navigation:** jump to the first or last page, navigate between pages, or move forward and backward by ten pages.
- **Keyboard shortcuts:** navigate and control zoom without using the mouse.

## 🖥️ Technologies

| Technology | Purpose |
|---|---|
| JavaScript (ES Modules) | Application logic and functionality |
| HTML5 | Interface structure |
| CSS3 | Styling and themes |
| PDF.js | PDF loading and rendering |
| PageFlip | Page-flipping effect |
| IndexedDB | Local document and reading progress storage |
| WebExtension API | Browser extension integration |
| Vite | Build and bundling |
| Bootstrap Icons | Interface icons |

## 📖 Reading modes

### Page mode

Traditional reading experience with navigation, zoom, and page adjustment controls.

### Book mode

Book-like visualization with a page-flipping effect.

## 🎨 Customization

BookReader allows users to customize both the interface and the appearance of PDF documents.

**Interface themes:**
- Light
- Dark

**Document themes:**
- Original
- Sepia
- Dark

Both settings work independently.

## 🚀 Installation and development

### Prerequisites

- [Node.js](https://nodejs.org/)
- npm
- A browser compatible with WebExtension APIs

### Clone the repository

```bash
git clone https://github.com/eduardoolima/BookReader.git
cd BookReader
```

### Install dependencies

```bash
npm install
```

### Run in development mode

```bash
npm run dev
```

### Build for production

```bash
npm run build
```

The production files will be generated in the `dist/` directory.

### Load the extension in your browser

**Google Chrome / Microsoft Edge**

1. Run `npm run build`.
2. Open `chrome://extensions/` or `edge://extensions/`.
3. Enable **Developer mode**.
4. Click **Load unpacked**.
5. Select the `dist/` directory.

## 💾 Storage and privacy

BookReader uses local browser storage to keep documents and reading preferences.

- Documents are stored using IndexedDB.
- Reading progress is saved individually for each document.
- Appearance preferences are stored locally.
- Original PDF files are never modified.

## 🛠️ Project status

**Under development.**

BookReader is actively evolving, with a focus on performance, usability, and support for large documents.

One of the main goals is to provide a smooth reading experience even with books containing hundreds or over a thousand pages, avoiding unnecessary rendering of the entire document at once.

## 📌 Future improvements

Potential features for future releases:

- Visual document library management.
- PDF text search.
- Bookmarks and favorites.
- Reading annotations.
- Additional customization options.
- Performance improvements and memory optimization.

## 📄 License

This project is licensed under the terms of the **Apache License 2.0**.

You are free to use, modify, and distribute this software, including for commercial purposes, subject to the conditions of the license.

See the [LICENSE](./LICENSE) file for the full license text.
