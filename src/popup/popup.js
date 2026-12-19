
import browser from "webextension-polyfill";
import { saveDocument, getLastDocument } from "../services/storage.service.js";

const openPdfButton = document.getElementById("openPdfButton");
const pdfFileInput = document.getElementById("pdfFileInput");
const lastDocument = document.getElementById("lastDocument");
const statusMessage = document.getElementById("statusMessage");

async function loadLastDocument() {
    try {
        const document = await getLastDocument();

        if (document) {
            lastDocument.textContent = document.name;
        }
    } catch (error) {
        console.error("Erro ao recuperar documento:", error);
    }
}

openPdfButton.addEventListener("click", () => {
    statusMessage.textContent = "";
    pdfFileInput.click();
});

pdfFileInput.addEventListener("change", async () => {
    const file = pdfFileInput.files[0];

    if (!file) {
        return;
    }

    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
        statusMessage.textContent = "Selecione um arquivo PDF válido.";
        return;
    }

    try {
        openPdfButton.disabled = true;
        statusMessage.textContent = "Abrindo documento...";

        await saveDocument(file);

        await browser.tabs.create({
            url: browser.runtime.getURL("reader/reader.html")
        });

        window.close();
    } catch (error) {
        console.error("Erro ao abrir PDF:", error);
        statusMessage.textContent = "Não foi possível abrir o documento.";
        openPdfButton.disabled = false;
    }
});

loadLastDocument();
