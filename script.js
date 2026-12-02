
const bookList = document.getElementById("bookList");
const searchInput = document.getElementById("searchInput");
const bookCount = document.getElementById("bookCount");

const queuePanel = document.getElementById("queuePanel");
const queueTitle = document.getElementById("queueTitle");
const queueList = document.getElementById("queueList");
const closeQueueButton = document.getElementById("closeQueueButton");

const toast = document.getElementById("toast");

let booksCache = [];
let toastTimer = null;


// ================================
// 顯示提示訊息
// ================================

function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 2800);
}


// ================================
// API 通訊
// ================================

async function apiRequest(url, options = {}) {
    const response = await fetch(url, options);

    let data;

    try {
        data = await response.json();
    } catch {
        throw new Error("伺服器回傳的資料格式錯誤。");
    }

    if (!response.ok) {
        throw new Error(data.message || "操作失敗。");
    }

    return data;
}


function postData(url, data) {
    return apiRequest(url, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(data)
    });
}


// ================================
// 取得書籍資料
// ================================

async function loadBooks() {
    try {
        const data = await apiRequest("/api/books");

        booksCache = data.books;

        displayBooks(booksCache);

    } catch (error) {
        bookList.innerHTML = "";

        const message = document.createElement("p");
        message.className = "empty-message";
        message.textContent = "無法載入書籍資料：" + error.message;

        bookList.appendChild(message);

        showToast(error.message);
    }
}


// ================================
// 建立書籍卡片
// ================================

function displayBooks(bookData) {
    bookList.innerHTML = "";

    bookCount.textContent = `共 ${bookData.length} 本書籍`;

    if (bookData.length === 0) {
        const message = document.createElement("p");
        message.className = "empty-message";
        message.textContent = "找不到符合條件的書籍。";

        bookList.appendChild(message);
        return;
    }

    bookData.forEach(book => {
        const card = document.createElement("article");
        card.className = "book-card";

        const top = document.createElement("div");
        top.className = "book-top";

        const category = document.createElement("span");
        category.className = "book-category";
        category.textContent = book.category;

        const id = document.createElement("span");
        id.className = "book-id";
        id.textContent = book.id;

        top.append(category, id);

        const title = document.createElement("h3");
        title.className = "book-title";
        title.textContent = book.title;

        const price = document.createElement("p");
        price.className = "book-price";
        price.textContent = `$${book.price} `;

        const priceSmall = document.createElement("small");
        priceSmall.textContent = "TWD";
        price.appendChild(priceSmall);

        const stats = document.createElement("div");
        stats.className = "book-stats";

        const stockItem = document.createElement("div");
        stockItem.className = "stat-item";

        const stockLabel = document.createElement("span");
        stockLabel.textContent = "目前庫存";

        const stockValue = document.createElement("strong");
        stockValue.textContent = book.stock;
        
        if (book.stock === 0) {
            stockValue.classList.add("stock-zero");
        }

        stockItem.append(stockLabel, stockValue);

        const waitingItem = document.createElement("div");
        waitingItem.className = "stat-item";

        const waitingLabel = document.createElement("span");
        waitingLabel.textContent = "候補人數";

        const waitingValue = document.createElement("strong");
        waitingValue.textContent = book.waiting;

        waitingItem.append(waitingLabel, waitingValue);

        stats.append(stockItem, waitingItem);

        const actions = document.createElement("div");
        actions.className = "book-actions";

        const joinButton = document.createElement("button");
        joinButton.className = "action-button join-button";
        joinButton.textContent = "加入候補";
        joinButton.addEventListener("click", () => {
            joinQueue(book.id);
        });

        const queueButton = document.createElement("button");
        queueButton.className = "action-button queue-button";
        queueButton.textContent = "查看候補";
        queueButton.addEventListener("click", () => {
            showQueue(book.id);
        });

        const releaseButton = document.createElement("button");
        releaseButton.className = "action-button release-button";
        releaseButton.textContent = "賣家釋出庫存";
        releaseButton.addEventListener("click", () => {
            releaseStock(book.id);
        });

        actions.append(joinButton, queueButton, releaseButton);

        card.append(top, title, price, stats, actions);

        bookList.appendChild(card);
    });
}


// ================================
// 搜尋書籍
// ================================

function searchBooks() {
    const keyword = searchInput.value.trim().toLowerCase();

    const filteredBooks = booksCache.filter(book => {
        return (
            book.title.toLowerCase().includes(keyword) ||
            book.id.toLowerCase().includes(keyword) ||
            book.category.toLowerCase().includes(keyword)
        );
    });

    displayBooks(filteredBooks);
}

searchInput.addEventListener("input", searchBooks);


// ================================
// 買家加入候補
// ================================

async function joinQueue(bookId) {
    const buyerName = prompt("請輸入你的姓名：");

    if (buyerName === null) {
        return;
    }

    const name = buyerName.trim();

    if (!name) {
        showToast("姓名不能為空白。");
        return;
    }

    try {
        const result = await postData("/api/apply", {
            book_id: bookId,
            name: name
        });

        showToast(result.message);

        await loadBooks();
        await showQueue(bookId);

    } catch (error) {
        showToast(error.message);
    }
}


// ================================
// 查看候補名單
// ================================

async function showQueue(bookId) {
    try {
        const data = await apiRequest(
            `/api/queue/${encodeURIComponent(bookId)}`
        );

        const book = booksCache.find(item => item.id === bookId);

        queueTitle.textContent = book
            ? `${book.title}－候補名單`
            : "候補名單";

        queueList.innerHTML = "";

        if (data.queue.length === 0) {
            const message = document.createElement("p");
            message.className = "empty-message";
            message.textContent = "目前沒有候補者。";

            queueList.appendChild(message);

        } else {
            data.queue.forEach(person => {
                const item = document.createElement("div");
                item.className = "queue-item";

                const personInfo = document.createElement("div");
                personInfo.className = "queue-person";

                const number = document.createElement("span");
                number.className = "queue-number";
                number.textContent = person.position;

                const name = document.createElement("span");
                name.className = "queue-name";
                name.textContent = person.name;

                personInfo.append(number, name);

                const cancelButton = document.createElement("button");
                cancelButton.textContent = "取消候補";

                cancelButton.addEventListener("click", () => {
                    cancelQueue(bookId, person.name);
                });

                item.append(personInfo, cancelButton);

                queueList.appendChild(item);
            });
        }

        queuePanel.classList.remove("hidden");

        queuePanel.scrollIntoView({
            behavior: "smooth",
            block: "nearest"
        });

    } catch (error) {
        showToast(error.message);
    }
}


// ================================
// 買家取消候補
// ================================

async function cancelQueue(bookId, buyerName) {
    const confirmed = confirm(
        `確定要取消 ${buyerName} 的候補資格嗎？`
    );

    if (!confirmed) {
        return;
    }

    try {
        const result = await postData("/api/cancel", {
            book_id: bookId,
            name: buyerName
        });

        showToast(result.message);

        await loadBooks();
        await showQueue(bookId);

    } catch (error) {
        showToast(error.message);
    }
}


// ================================
// 賣家釋出庫存
// ================================

async function releaseStock(bookId) {
    const book = booksCache.find(item => item.id === bookId);

    if (!book) {
        showToast("找不到這本書。");
        return;
    }

    const confirmed = confirm(
        `確定要釋出「${book.title}」的庫存嗎？`
    );

    if (!confirmed) {
        return;
    }

    try {
        const result = await postData("/api/release", {
            book_id: bookId
        });

        showToast(result.message);

        await loadBooks();
        await showQueue(bookId);

    } catch (error) {
        showToast(error.message);
    }
}


// ================================
// 關閉候補名單
// ================================

closeQueueButton.addEventListener("click", () => {
    queuePanel.classList.add("hidden");
});


// ================================
// 網頁啟動
// ================================

loadBooks();
