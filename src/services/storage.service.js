
const DB_NAME = "BookReaderDB";
const DB_VERSION = 2;
const STORE_NAME = "documents";
const LATEST_DOCUMENT_KEY = "latest";

function openDatabase() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = () => {
            const database = request.result;

            if (!database.objectStoreNames.contains(STORE_NAME)) {
                database.createObjectStore(STORE_NAME);
            }
        };

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

function createDocumentId(file) {
    return `${file.name}::${file.size}::${file.lastModified}`;
}

function migrateLegacyDocument(store, savedDocument) {
    if (!savedDocument?.file) {
        return;
    }

    const documentId = createDocumentId(savedDocument.file);

    //store.put(savedDocument, documentId);
    store.put({
        ...savedDocument,
        id: documentId
    }, documentId);
    store.put({ documentId }, LATEST_DOCUMENT_KEY);
}

export async function saveDocument(file) {
    const database = await openDatabase();

    return new Promise((resolve, reject) => {
        const transaction = database.transaction(STORE_NAME, "readwrite");
        const store = transaction.objectStore(STORE_NAME);

        const documentId = createDocumentId(file);
        const latestRequest = store.get(LATEST_DOCUMENT_KEY);

        latestRequest.onsuccess = () => {
            const latest = latestRequest.result;

            // Migra o formato antigo, caso ainda exista.
            if (latest?.file) {
                migrateLegacyDocument(store, latest);
            }

            const request = store.get(documentId);

            request.onsuccess = () => {
                const previousDocument = request.result;

                store.put({
                    id: documentId,
                    name: file.name,
                    type: file.type,
                    size: file.size,
                    lastModified: file.lastModified,
                    file,
                    progress: previousDocument?.progress ?? null
                }, documentId);

                store.put({ documentId }, LATEST_DOCUMENT_KEY);
            };
        };

        transaction.oncomplete = () => {
            database.close();
            resolve(documentId);
        };

        transaction.onerror = () => {
            database.close();
            reject(transaction.error);
        };

        transaction.onabort = () => {
            database.close();
            reject(
                transaction.error ||
                new Error("Não foi possível salvar o documento.")
            );
        };
    });
}

export async function getLastDocument() {
    const database = await openDatabase();

    return new Promise((resolve, reject) => {
        const transaction = database.transaction(STORE_NAME, "readwrite");
        const store = transaction.objectStore(STORE_NAME);

        let result = null;

        const request = store.get(LATEST_DOCUMENT_KEY);

        request.onsuccess = () => {
            const latest = request.result;

            if (!latest) {
                return;
            }

            // Compatibilidade com o formato antigo.
            if (latest.file) {
                migrateLegacyDocument(store, latest);
                result = {
                    ...latest,
                    id: createDocumentId(latest.file)
                };
                return;
            }

            if (!latest.documentId) {
                return;
            }

            const documentRequest = store.get(latest.documentId);

            documentRequest.onsuccess = () => {
                result = documentRequest.result ?? null;
            };
        };

        transaction.oncomplete = () => {
            database.close();
            resolve(result);
        };

        transaction.onerror = () => {
            database.close();
            reject(transaction.error);
        };

        transaction.onabort = () => {
            database.close();
            reject(transaction.error);
        };
    });
}

export async function updateDocumentProgress(progress, documentId = null) {
    const database = await openDatabase();

    return new Promise((resolve, reject) => {
        const transaction = database.transaction(STORE_NAME, "readwrite");
        const store = transaction.objectStore(STORE_NAME);

        function saveProgress(savedDocument, documentKey) {
            if (!savedDocument) {
                return;
            }

            savedDocument.progress = {
                ...progress,
                updatedAt: Date.now()
            };

            store.put(savedDocument, documentKey);
        }

        if (documentId) {
            const request = store.get(documentId);

            request.onsuccess = () => {
                saveProgress(request.result, documentId);
            };
        } else {
            const latestRequest = store.get(LATEST_DOCUMENT_KEY);

            latestRequest.onsuccess = () => {
                const latest = latestRequest.result;

                if (!latest) {
                    return;
                }

                // Compatibilidade com registro antigo.
                if (latest.file) {
                    const legacyId = createDocumentId(latest.file);

                    latest.id = legacyId;
                    migrateLegacyDocument(store, latest);
                    saveProgress(latest, legacyId);
                    return;
                }

                if (!latest.documentId) {
                    return;
                }

                const documentRequest = store.get(latest.documentId);

                documentRequest.onsuccess = () => {
                    saveProgress(documentRequest.result);
                };
            };
        }

        transaction.oncomplete = () => {
            database.close();
            resolve();
        };

        transaction.onerror = () => {
            database.close();
            reject(transaction.error);
        };

        transaction.onabort = () => {
            database.close();
            reject(
                transaction.error ||
                new Error("Não foi possível salvar o progresso.")
            );
        };
    });
}
