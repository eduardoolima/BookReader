
export class PdfPageRenderer {
    constructor(pdfDocument, maxCacheSize = 8) {
        this.pdfDocument = pdfDocument;
        this.maxCacheSize = maxCacheSize;

        this.cache = new Map();
        this.pendingRenders = new Map();
        this.activeTasks = new Set();
        this.retiredUrls = new Set();

        this.cacheGeneration = 0;
        this.preloadSequence = 0;
    }

    async renderPage(pageNumber, options) {
        const generation = this.cacheGeneration;

        const {
            containerWidth,
            containerHeight,
            zoomMode = "page",
            zoomFactor = 1,
            padding = 32,
            outputScale = window.devicePixelRatio || 1
        } = options;

        if (pageNumber < 1 || pageNumber > this.pdfDocument.numPages) {
            throw new Error(`Página inválida: ${pageNumber}`);
        }

        const page = await this.pdfDocument.getPage(pageNumber);

        if (generation !== this.cacheGeneration) {
            throw new Error("Renderização cancelada.");
        }

        const originalViewport = page.getViewport({ scale: 1 });

        const widthScale = Math.max(
            0.1,
            (containerWidth - padding) / originalViewport.width
        );

        const heightScale = Math.max(
            0.1,
            (containerHeight - padding) / originalViewport.height
        );

        let baseScale;

        switch (zoomMode) {
            case "width":
                baseScale = widthScale;
                break;

            case "height":
                baseScale = heightScale;
                break;

            case "page":
            default:
                baseScale = Math.min(widthScale, heightScale);
                break;
        }

        const scale = baseScale * zoomFactor;
        const cacheKey = [
            pageNumber,
            scale.toFixed(4),
            outputScale
        ].join(":");

        if (this.cache.has(cacheKey)) {
            const cached = this.cache.get(cacheKey);

            this.cache.delete(cacheKey);
            this.cache.set(cacheKey, cached);

            return cached;
        }

        if (this.pendingRenders.has(cacheKey)) {
            return this.pendingRenders.get(cacheKey);
        }

        const renderPromise = this.createPageImage(
            page,
            scale,
            outputScale
        );

        this.pendingRenders.set(cacheKey, renderPromise);

        try {
            const result = await renderPromise;

            if (generation !== this.cacheGeneration) {
                URL.revokeObjectURL(result.imageUrl);
                throw new Error("Renderização cancelada.");
            }

            this.cache.set(cacheKey, result);
            this.evictOldPages();

            return result;
        } finally {
            if (this.pendingRenders.get(cacheKey) === renderPromise) {
                this.pendingRenders.delete(cacheKey);
            }
        }
    }


    async preloadPages(currentPage, options, settings = {}) {
        const {
            before = 1,
            after = 3
        } = settings;

        const sequence = ++this.preloadSequence;
        const totalPages = this.pdfDocument.numPages;

        // Prioriza as páginas seguintes, pois normalmente o usuário avança.
        const pages = [];

        for (let i = 1; i <= after; i++) {
            const page = currentPage + i;

            if (page <= totalPages) {
                pages.push(page);
            }
        }

        for (let i = 1; i <= before; i++) {
            const page = currentPage - i;

            if (page >= 1) {
                pages.push(page);
            }
        }

        for (const pageNumber of pages) {
            // Uma navegação mais recente cancela o restante do pré-carregamento.
            if (sequence !== this.preloadSequence) {
                break;
            }

            try {
                await this.renderPage(pageNumber, options);
            } catch (error) {
                // Falhas no pré-carregamento não devem interromper a leitura.
                if (sequence === this.preloadSequence) {
                    console.warn(
                        `Não foi possível pré-carregar a página ${pageNumber}:`,
                        error
                    );
                }
            }
        }
    }


    async createPageImage(page, scale, outputScale) {
        const viewport = page.getViewport({ scale });

        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");

        canvas.width = Math.floor(viewport.width * outputScale);
        canvas.height = Math.floor(viewport.height * outputScale);

        const renderTask = page.render({
            canvas,
            canvasContext: context,
            viewport,
            transform: outputScale !== 1
                ? [outputScale, 0, 0, outputScale, 0, 0]
                : null
        });

        this.activeTasks.add(renderTask);

        try {
            await renderTask.promise;

            const blob = await new Promise((resolve, reject) => {
                canvas.toBlob(result => {
                    if (result) {
                        resolve(result);
                    } else {
                        reject(new Error(
                            "Não foi possível gerar a imagem da página."
                        ));
                    }
                }, "image/png");
            });

            return {
                imageUrl: URL.createObjectURL(blob),
                width: viewport.width,
                height: viewport.height,
                scale
            };
        } finally {
            canvas.width = 0;
            canvas.height = 0;
            this.activeTasks.delete(renderTask);
        }
    }

    evictOldPages() {
        while (this.cache.size > this.maxCacheSize) {
            const oldestKey = this.cache.keys().next().value;
            const oldest = this.cache.get(oldestKey);

            this.cache.delete(oldestKey);
            this.retiredUrls.add(oldest.imageUrl);
        }
    }

    collectGarbage(referencedUrls = new Set()) {
        for (const imageUrl of this.retiredUrls) {
            if (referencedUrls.has(imageUrl)) {
                continue;
            }

            URL.revokeObjectURL(imageUrl);
            this.retiredUrls.delete(imageUrl);
        }
    }

    clearCache() {
        this.preloadSequence++;
        this.cacheGeneration++;

        for (const task of this.activeTasks) {
            try {
                task.cancel();
            } catch {
                // A tarefa pode já ter sido finalizada.
            }
        }

        this.activeTasks.clear();

        for (const item of this.cache.values()) {
            this.retiredUrls.add(item.imageUrl);
        }

        this.cache.clear();
        this.pendingRenders.clear();
    }

    destroy(referencedUrls = new Set()) {
        this.clearCache();
        this.collectGarbage(referencedUrls);
    }
}
