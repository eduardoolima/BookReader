
import browser from "webextension-polyfill";
import {saveDocument, getLastDocument} from "../services/storage.service.js";
import { initializeTheme } from "../services/theme.service.js";
import "bootstrap-icons/font/bootstrap-icons.css";

const openPdfButton = document.getElementById("openPdfButton");
const continueReadingButton = document.getElementById("continueReadingButton");
const pdfFileInput = document.getElementById("pdfFileInput");
const lastDocument = document.getElementById("lastDocument");
const statusMessage = document.getElementById("statusMessage");

const AUTO_OPEN_SETTING = "autoOpenLastDocument";

async function openReader() {
    await browser.tabs.create({
        url: browser.runtime.getURL("reader/reader.html")
    });
}


async function loadLastDocument() {
    try {
        const settings = await browser.storage.local.get(AUTO_OPEN_SETTING);
        const autoOpen = settings[AUTO_OPEN_SETTING] === true;

        const savedDocument = await getLastDocument();

        if (!savedDocument) {
            lastDocument.textContent = "Nenhum documento aberto";
            continueReadingButton.hidden = true;
            return;
        }

        lastDocument.textContent = savedDocument.name;
        continueReadingButton.hidden = false;


    } catch (error) {
        console.error("Erro ao recuperar documento:", error);
        statusMessage.textContent = "Não foi possível recuperar o último documento.";
    }
}


continueReadingButton.addEventListener("click", async () => {
    try {
        continueReadingButton.disabled = true;
        statusMessage.textContent = "Abrindo documento...";

        await openReader();

    } catch (error) {
        console.error("Erro ao continuar leitura:", error);
        statusMessage.textContent = "Não foi possível abrir o documento.";
        continueReadingButton.disabled = false;
    }
});

openPdfButton.addEventListener("click", () => {
    statusMessage.textContent = "";
    pdfFileInput.click();
});

pdfFileInput.addEventListener("change", async () => {
    const file = pdfFileInput.files[0];

    if (!file) {
        return;
    }

    if (
        file.type !== "application/pdf" &&
        !file.name.toLowerCase().endsWith(".pdf")
    ) {
        statusMessage.textContent = "Selecione um arquivo PDF válido.";
        return;
    }

    try {
        openPdfButton.disabled = true;
        continueReadingButton.disabled = true;
        statusMessage.textContent = "Abrindo documento...";

        await saveDocument(file);

        await openReader();

    } catch (error) {
        console.error("Erro ao abrir PDF:", error);
        statusMessage.textContent = "Não foi possível abrir o documento.";

        openPdfButton.disabled = false;
        continueReadingButton.disabled = false;
    }
});


loadLastDocument();
initializeTheme("themeToggleButton");
