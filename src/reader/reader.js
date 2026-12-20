import {getLastDocument, updateDocumentProgress} from "../services/storage.service.js";
import * as pdfjsLib from "pdfjs-dist";
import pdfjsWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { PdfPageRenderer } from "../services/pdf-renderer.service.js";
import { PageFlip } from "page-flip";
import { initializeTheme } from "../services/theme.service.js";
import "bootstrap-icons/font/bootstrap-icons.css";
import { initializePdfTheme } from "../services/pdf-theme.service.js";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

const documentName = document.getElementById("documentName");
const readerContent = document.getElementById("readerContent");

const zoomOutButton = document.getElementById("zoomOut");
const zoomInButton = document.getElementById("zoomIn");
const zoomLevelIndicator = document.getElementById("zoomLevel");

const fitWidthButton = document.getElementById("fitWidth");
const fitHeightButton = document.getElementById("fitHeight");
const fitPageButton = document.getElementById("fitPage");

const navigationButtons = document.querySelectorAll(".navigationButton");
const pageIndicators = document.querySelectorAll(".pageIndicator");

const fullscreenButton = document.getElementById("fullscreenButton");

const toggleViewModeButton = document.getElementById("toggleViewMode");
const readerLayout = document.querySelector(".reader-layout");

let viewMode = "page";
let pageFlip = null;
let bookPages = [];
let bookRenderSequence = 0;

let pdfDocument = null;
let currentDocumentId = null;
let currentPage = 1;
let zoomMode = "page";
let zoomFactor = 1;

let resizeTimer = null;
let lastBookContainerSize = null;

let progressSaveTimer = null;

const PROGRESS_SAVE_DELAY = 600;

const MIN_ZOOM = 0.25;
const MAX_ZOOM = 5;
const ZOOM_STEP = 1.2;

let pdfRenderer = null;
let renderSequence = 0;

navigationButtons.forEach((button) => {
    button.addEventListener("click", () => {
        const actions = {
            first: () => navigateToPage(1),
            back10: () => navigateToPage(currentPage - 10),
            previous: previousPage,
            next: nextPage,
            next10: () => navigateToPage(currentPage + 10),
            last: () => navigateToPage(pdfDocument.numPages)
        };

        actions[button.dataset.action]?.();
    });
});

function getReferencedImageUrls() {
    const urls = new Set();

    readerContent.querySelectorAll("img").forEach(image => {
        if (image.src.startsWith("blob:")) {
            urls.add(image.src);
        }
    });

    return urls;
}

function collectUnusedPdfImages() {
    if (!pdfRenderer) return;

    pdfRenderer.collectGarbage(getReferencedImageUrls());
}

async function initializeReader() {
    try {
        const savedDocument = await getLastDocument();

        if (!savedDocument) {
            documentName.textContent = "Nenhum documento";
            readerContent.textContent = "Nenhum PDF foi selecionado.";
            return;
        }

        documentName.textContent = savedDocument.name;
        currentDocumentId = savedDocument.id;
        await loadPdf(savedDocument.file, savedDocument.progress);        

    } catch (error) {
        console.error("Erro ao carregar documento:", error);
        readerContent.textContent = "Não foi possível carregar o documento.";
    }
}

async function loadPdf(file, savedProgress = null) {
    if (!file) {
        throw new Error("Arquivo PDF não encontrado.");
    }

    const data = await file.arrayBuffer();

    pdfDocument = await pdfjsLib.getDocument({ data }).promise;

    pdfRenderer?.destroy();
    pdfRenderer = new PdfPageRenderer(pdfDocument, 8);        

    const savedPage = Number(savedProgress?.currentPage);

    currentPage = Number.isInteger(savedPage)
        ? Math.min(Math.max(savedPage, 1), pdfDocument.numPages)
        : 1;

    const validZoomModes = ["page", "width", "height"];

    zoomMode = validZoomModes.includes(savedProgress?.zoomMode)
        ? savedProgress.zoomMode
        : "page";

    const savedZoomFactor = Number(savedProgress?.zoomFactor);

    zoomFactor = Number.isFinite(savedZoomFactor)
        ? Math.min(Math.max(savedZoomFactor, MIN_ZOOM), MAX_ZOOM)
        : 1;

    viewMode = savedProgress?.viewMode === "book"
        ? "book"
        : "page";

    if (viewMode === "book") {
        await initializeBookMode();
    } else {
        await renderPage(currentPage);
    }
    
    updateNavigation();
}


async function renderPage(pageNumber) {
    if (!pdfDocument || !pdfRenderer) {
        return;
    }

    if (viewMode === "book") {
        await rebuildBookMode();
        return;
    }

    const currentSequence = ++renderSequence;

    try {
        const result = await pdfRenderer.renderPage(pageNumber, {
            containerWidth: readerContent.clientWidth,
            containerHeight: readerContent.clientHeight,
            zoomMode,
            zoomFactor,
            outputScale: window.devicePixelRatio || 1
        });

        if (currentSequence !== renderSequence) {
            return;
        }

        zoomLevelIndicator.textContent =
            `${Math.round(result.scale * 100)}%`;

        const image = new Image();

        image.src = result.imageUrl;
        image.style.width = `${result.width}px`;
        image.style.height = `${result.height}px`;
        image.style.maxWidth = "none";

        readerContent.replaceChildren(image);

        const preloadOptions = {
            containerWidth: readerContent.clientWidth,
            containerHeight: readerContent.clientHeight,
            zoomMode,
            zoomFactor,
            padding: 32
        };

        void pdfRenderer.preloadPages(currentPage, preloadOptions, {
            before: 1,
            after: 3
        });

        collectUnusedPdfImages();

    } catch (error) {
        if (error.name === "RenderingCancelledException") {
            return;
        }

        console.error("Erro ao renderizar página:", error);
        throw error;
    }
}


async function initializeBookMode() {
    if (!pdfDocument || !pdfRenderer || pageFlip) {
        return;
    }

    const firstPage = await pdfDocument.getPage(1);
    const originalViewport = firstPage.getViewport({ scale: 1 });

    const availableWidth = Math.max(
        200,
        Math.floor((readerContent.clientWidth - 32) / 2)
    );

    const availableHeight = Math.max(
        300,
        readerContent.clientHeight - 32
    );

    const pageScale = Math.min(
        availableWidth / originalViewport.width,
        availableHeight / originalViewport.height
    );

    const pageWidth = Math.floor(originalViewport.width * pageScale * zoomFactor);
    const pageHeight = Math.floor(originalViewport.height * pageScale * zoomFactor);

    lastBookContainerSize = {
        width: readerContent.clientWidth,
        height: readerContent.clientHeight
    };

    const bookElement = document.createElement("div");
    bookElement.id = "flipBook";

    readerContent.replaceChildren(bookElement);
    readerContent.classList.add("book-mode");
    readerLayout.classList.add("book-layout");

    bookPages = [];

    // Criamos apenas elementos HTML leves.
    // Nenhuma página é renderizada antecipadamente.
    for (let i = 0; i < pdfDocument.numPages; i++) {
        const pageElement = document.createElement("div");

        pageElement.className = "book-page";
        pageElement.dataset.pageNumber = String(i + 1);

        const placeholder = document.createElement("span");
        placeholder.className = "page-placeholder";
        placeholder.textContent = `Página ${i + 1}`;

        pageElement.appendChild(placeholder);

        bookPages.push(pageElement);
    }

    pageFlip = new PageFlip(bookElement, {
        width: pageWidth,
        height: pageHeight,
        size: "fixed",
        minWidth: pageWidth,
        maxWidth: pageWidth,
        minHeight: pageHeight,
        maxHeight: pageHeight,
        startPage: currentPage - 1,
        drawShadow: true,
        flippingTime: 700,
        usePortrait: true,
        showCover: true,
        maxShadowOpacity: 0.5,
        mobileScrollSupport: false
    });

    pageFlip.on("flip", event => {
        currentPage = event.data + 1;

        updateNavigation();
        renderBookWindow(event.data);
        scheduleProgressSave();
    });

    pageFlip.loadFromHTML(bookPages);

    await renderBookWindow(currentPage - 1);

    toggleViewModeButton.innerHTML = "<i class='bi bi-file-text'></i> Modo página";
}

async function rebuildBookMode() {
    if (viewMode !== "book" || !pdfDocument) {
        return;
    }

    const pageToPreserve = pageFlip
        ? pageFlip.getCurrentPageIndex() + 1
        : currentPage;


    bookRenderSequence++;

    if (pageFlip) {
        pageFlip.destroy();
        pageFlip = null;
    }

    await initializeBookMode();

    currentPage = pageToPreserve;
}

async function renderBookWindow(centerIndex) {
    if (!pageFlip || !pdfRenderer) {
        return;
    }

    const sequence = ++bookRenderSequence;

    // Mantém uma janela de até oito páginas ao redor da leitura.
    const start = Math.max(0, centerIndex - 3);
    const end = Math.min(pdfDocument.numPages - 1, centerIndex + 4);

    // Remove imagens que não fazem mais parte da janela.
    bookPages.forEach((pageElement, index) => {
        if (index < start || index > end) {
            const image = pageElement.querySelector("img");

            if (image) {
                image.remove();
            }

            if (!pageElement.querySelector(".page-placeholder")) {
                const placeholder = document.createElement("span");
                placeholder.className = "page-placeholder";
                placeholder.textContent = `Página ${index + 1}`;
                pageElement.appendChild(placeholder);
            }
        }
    });

    const pageWidth = Math.max(
        200,
        Math.floor(readerContent.clientWidth / 2)
    );

    const pageHeight = readerContent.clientHeight;

    const renderOptions = {
        containerWidth: pageWidth,
        containerHeight: pageHeight,
        zoomMode,
        zoomFactor,
        outputScale: window.devicePixelRatio || 1
    };

    // Renderiza primeiro a página atual e depois as vizinhas.
    const indexes = [];

    for (let index = start; index <= end; index++) {
        indexes.push(index);
    }

    indexes.sort((a, b) => {
        return Math.abs(a - centerIndex) - Math.abs(b - centerIndex);
    });

    for (const index of indexes) {
        if (sequence !== bookRenderSequence) {
            return;
        }

        const pageElement = bookPages[index];

        if (pageElement.querySelector("img")) {
            continue;
        }

        try {
            const result = await pdfRenderer.renderPage(
                index + 1,
                renderOptions
            );

            if (index === centerIndex) {
                zoomLevelIndicator.textContent =
                    `${Math.round(result.scale * 100)}%`;
            }

            if (sequence !== bookRenderSequence) {
                return;
            }

            const image = new Image();

            image.src = result.imageUrl;
            image.alt = `Página ${index + 1}`;

            pageElement.replaceChildren(image);

        } catch (error) {
            if (error.name === "RenderingCancelledException") {
                continue;
            }

            console.error(
                `Erro ao renderizar página ${index + 1}:`,
                error
            );
        }
    }
    collectUnusedPdfImages();
    const preloadOptions = {
        containerWidth: readerContent.clientWidth / 2,
        containerHeight: readerContent.clientHeight,
        zoomMode,
        zoomFactor,
        padding: 32
    };

    void pdfRenderer.preloadPages(centerIndex + 1, preloadOptions, {
        before: 1,
        after: 2
    });
}

async function destroyBookMode() {
    bookRenderSequence++;

    if (pageFlip) {
        pageFlip.destroy();
        pageFlip = null;
    }

    bookPages = [];

    readerContent.classList.remove("book-mode");
    readerLayout.classList.remove("book-layout");

    toggleViewModeButton.innerHTML = "<i class='bi bi-book'></i> Modo livro";

    await renderPage(currentPage);
    collectUnusedPdfImages();
}

async function toggleViewMode() {
    if (!pdfDocument) {
        return;
    }

    try {
        if (viewMode === "page") {
            viewMode = "book";
            await initializeBookMode();
        } else {
            viewMode = "page";
            await destroyBookMode();
        }
        scheduleProgressSave();
    } catch (error) {
        console.error("Erro ao alternar modo de leitura:", error);
    }
}

toggleViewModeButton.addEventListener("click", toggleViewMode);


function handleWindowResize() {
    clearTimeout(resizeTimer);

    resizeTimer = setTimeout(async () => {
        if (!pdfDocument || !pdfRenderer) {
            return;
        }

        if (viewMode === "book") {
            const currentSize = {
                width: readerContent.clientWidth,
                height: readerContent.clientHeight
            };

            if (!lastBookContainerSize) {
                await rebuildBookMode();
                return;
            }

            const widthChanged =
                Math.abs(currentSize.width - lastBookContainerSize.width) > 2;

            const heightChanged =
                Math.abs(currentSize.height - lastBookContainerSize.height) > 2;

            if (!widthChanged && !heightChanged) {
                return;
            }

            await rebuildBookMode();
            return;
        }

        await renderPage(currentPage);
    }, 180);
}


function updateNavigation() {
    pageIndicators.forEach((element) => {
        element.textContent = `${currentPage} / ${pdfDocument.numPages}`;
    });

    navigationButtons.forEach((button) => {
        const action = button.dataset.action;

        switch (action) {
            case "first":
            case "back10":
            case "previous":
                button.disabled = currentPage <= 1;
                break;

            case "next":
            case "next10":
            case "last":
                button.disabled = currentPage >= pdfDocument.numPages;
                break;
        }
    });
}

async function navigateToPage(pageNumber) {
    if (!pdfDocument) {
        return;
    }
    if(pageNumber <=1){
        pageNumber = 1
    }
    if(pageNumber > pdfDocument.numPages){
        pageNumber = pdfDocument.numPages;
    }    

    if (pageFlip) {
        currentPage = pageNumber;

        pageFlip.turnToPage(pageNumber - 1);

        updateNavigation();
        await renderBookWindow(pageNumber - 1);

        return;
    }

    currentPage = pageNumber;

    try {
        await renderPage(currentPage);
        updateNavigation();
        scheduleProgressSave();
    } catch (error) {
        console.error("Erro ao renderizar página:", error);
    }
}

function previousPage() {
    if (pageFlip) {
        pageFlip.flipPrev("bottom");
        return;
    }

    navigateToPage(currentPage - 1);
}

function nextPage() {
    if (pageFlip) {
        pageFlip.flipNext("bottom");
        return;
    }

    navigateToPage(currentPage + 1);
}

document.addEventListener("keydown", event => {
    // Não interceptar atalhos enquanto o usuário estiver digitando.
    const target = event.target;

    if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target.isContentEditable
    ) {
        return;
    }

    switch (event.key) {
        case "ArrowLeft":
            event.preventDefault();
            previousPage();
            break;

        case "ArrowRight":
            event.preventDefault();
            nextPage();
            break;

        case "PageUp":
            event.preventDefault();
            navigateToPage(currentPage - 10);
            break;

        case "PageDown":
            event.preventDefault();
            navigateToPage(currentPage + 10);
            break;

        case "Home":
            event.preventDefault();
            navigateToPage(1);
            break;

        case "End":
            event.preventDefault();

            if (pdfDocument) {
                navigateToPage(pdfDocument.numPages);
            }

            break;

        case "+":
        case "=":
            event.preventDefault();
            changeZoom(ZOOM_STEP);
            break;

        case "-":
        case "_":
            event.preventDefault();
            changeZoom(1 / ZOOM_STEP);
            break;

        case "1":
            event.preventDefault();
            setZoomMode("page");
            break;

        case "2":
            event.preventDefault();
            setZoomMode("width");
            break;

        case "3":
            event.preventDefault();
            setZoomMode("height");
            break;

        case "F11":
            event.preventDefault();
            toggleFullscreen();
            break;
    }
});

async function changeZoom(factor) {
    if (!pdfDocument) {
        return;
    }

    const newZoomFactor = zoomFactor * factor;

    if (newZoomFactor < MIN_ZOOM || newZoomFactor > MAX_ZOOM) {
        return;
    }

    zoomFactor = newZoomFactor;

    await renderPage(currentPage);
    scheduleProgressSave();
}

async function setZoomMode(mode) {
    if (!pdfDocument) {
        return;
    }

    zoomMode = mode;
    zoomFactor = 1;

    await renderPage(currentPage);
    scheduleProgressSave();
}

zoomInButton.addEventListener("click", () => {
    changeZoom(ZOOM_STEP);
});

zoomOutButton.addEventListener("click", () => {
    changeZoom(1 / ZOOM_STEP);
});

fitWidthButton.addEventListener("click", () => {
    setZoomMode("width");
});

fitHeightButton.addEventListener("click", () => {
    setZoomMode("height");
});

fitPageButton.addEventListener("click", () => {
    setZoomMode("page");
});

window.addEventListener("resize", () => {
    if (!pdfDocument) {
        return;
    }

    handleWindowResize()    
});


function getReadingProgress() {
    return {
        currentPage,
        zoomMode,
        zoomFactor,
        viewMode
    };
}

function scheduleProgressSave() {
    clearTimeout(progressSaveTimer);

    progressSaveTimer = setTimeout(async () => {
        try {
            await updateDocumentProgress(getReadingProgress(), currentDocumentId);
        } catch (error) {
            console.error("Erro ao salvar progresso:", error);
        }
    }, PROGRESS_SAVE_DELAY);
}


document.addEventListener("fullscreenchange", handleWindowResize);

async function toggleFullscreen() {
    try {
        if (!document.fullscreenElement) {
            await document.documentElement.requestFullscreen();
        } else {
            await document.exitFullscreen();
        }
    } catch (error) {
        console.error("Erro ao alterar tela cheia:", error);
    }
}

function updateFullscreenButton() {
    const isFullscreen = !!document.fullscreenElement;

    fullscreenButton.textContent = isFullscreen
        ? "⛶ Sair da tela cheia"
        : "⛶ Tela cheia";

    fullscreenButton.title = isFullscreen
        ? "Sair da tela cheia (F11)"
        : "Tela cheia (F11)";
}

fullscreenButton.addEventListener("click", toggleFullscreen);

initializeReader();
initializeTheme("themeToggleButton");
initializePdfTheme("pdfThemeSelect");