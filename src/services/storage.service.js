
const DB_NAME = "BookReaderDB";
const DB_VERSION = 1;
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

export async function saveDocument(file) {
    const database = await openDatabase();

    return new Promise((resolve, reject) => {
        const transaction = database.transaction(STORE_NAME, "readwrite");
        const store = transaction.objectStore(STORE_NAME);

        store.put({
            name: file.name,
            type: file.type,
            size: file.size,
            lastModified: file.lastModified,
            file
        }, LATEST_DOCUMENT_KEY);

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
            reject(transaction.error);
        };
    });
}

export async function getLastDocument() {
    const database = await openDatabase();

    return new Promise((resolve, reject) => {
        const transaction = database.transaction(STORE_NAME, "readonly");
        const request = transaction.objectStore(STORE_NAME).get(LATEST_DOCUMENT_KEY);

        request.onsuccess = () => {
            database.close();
            resolve(request.result ?? null);
        };

        request.onerror = () => {
            database.close();
            reject(request.error);
        };
    });
}
