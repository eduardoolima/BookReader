
import { getLastDocument } from "../services/storage.service.js";
import * as pdfjsLib from "pdfjs-dist";
import pdfjsWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";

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


let pdfDocument = null;
let currentPage = 1;
let zoomMode = "page";
let zoomFactor = 1;

const MIN_ZOOM = 0.25;
const MAX_ZOOM = 5;
const ZOOM_STEP = 1.2;

async function initializeReader() {
    try {
        const savedDocument = await getLastDocument();

        if (!savedDocument) {
            documentName.textContent = "Nenhum documento";
            readerContent.textContent = "Nenhum PDF foi selecionado.";
            return;
        }

        documentName.textContent = savedDocument.name;

        await loadPdf(savedDocument.file);

    } catch (error) {
        console.error("Erro ao carregar documento:", error);
        readerContent.textContent = "Não foi possível carregar o documento.";
    }
}

async function loadPdf(file) {
    if (!file) {
        throw new Error("Arquivo PDF não encontrado.");
    }

    const data = await file.arrayBuffer();

    pdfDocument = await pdfjsLib.getDocument({ data }).promise;

    currentPage = 1;

    await renderPage(currentPage);
    updateNavigation();
}

async function renderPage(pageNumber) {
    const page = await pdfDocument.getPage(pageNumber);

    const originalViewport = page.getViewport({ scale: 1 });

    const containerWidth = readerContent.clientWidth - 32;
    const containerHeight = readerContent.clientHeight - 32;

    const widthScale = containerWidth / originalViewport.width;
    const heightScale = containerHeight / originalViewport.height;

    let baseScale;

    switch (zoomMode) {
        case "width":
            baseScale = widthScale;
            break;

        case "height":
            baseScale = heightScale;
            break;

        case "page":
            baseScale = Math.min(widthScale, heightScale);
            break;

        default:
            baseScale = Math.min(widthScale, heightScale);
            break;
    }

    const scale = baseScale * zoomFactor;

    zoomLevelIndicator.textContent = `${Math.round(scale * 100)}%`;

    const viewport = page.getViewport({ scale });

    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");

    const outputScale = window.devicePixelRatio || 1;

    canvas.width = Math.floor(viewport.width * outputScale);
    canvas.height = Math.floor(viewport.height * outputScale);

    canvas.style.width = `${viewport.width}px`;
    canvas.style.height = `${viewport.height}px`;

    readerContent.replaceChildren(canvas);

    await page.render({
        canvas,
        canvasContext: context,
        viewport,
        transform: outputScale !== 1
            ? [outputScale, 0, 0, outputScale, 0, 0]
            : null
    }).promise;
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

    currentPage = pageNumber;

    try {
        await renderPage(currentPage);
        updateNavigation();
    } catch (error) {
        console.error("Erro ao renderizar página:", error);
    }
}

function previousPage(){
    navigateToPage(currentPage - 1);
}

function nextPage(){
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

        case "0":
            event.preventDefault();
            setZoomMode("page");
            break;

        case "1":
            event.preventDefault();
            setZoomMode("width");
            break;

        case "2":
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
}

async function setZoomMode(mode) {
    if (!pdfDocument) {
        return;
    }

    zoomMode = mode;
    zoomFactor = 1;

    await renderPage(currentPage);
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

    renderPage(currentPage);
});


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

document.addEventListener("fullscreenchange", () => {
    updateFullscreenButton();

    if (pdfDocument) {
        renderPage(currentPage);
    }
});


initializeReader();
