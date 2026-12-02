
// ==========================================
// 高科大二手教科書交換平台
// GitHub Pages 靜態展示版
// 使用 localStorage 儲存本機展示資料
// ==========================================

const bookList = document.getElementById("bookList");
const searchInput = document.getElementById("searchInput");
const bookCount = document.getElementById("bookCount");

const queuePanel = document.getElementById("queuePanel");
const queueTitle = document.getElementById("queueTitle");
const queueList = document.getElementById("queueList");
const closeQueueButton = document.getElementById("closeQueueButton");

const toast = document.getElementById("toast");

const STORAGE_KEY = "nkust_book_exchange_demo_v1";

let booksCache = [];
let toastTimer = null;
let currentQueueBookId = null;

// ==========================================
// 初始展示書籍
// ==========================================

const initialBooks = [
    {
        id: "B001",
        title: "工程數學",
        category: "工程學院",
        price: 350,
        stock: 2,
        waiting: 0
    },
    {
        id: "B002",
        title: "電路學",
        category: "電機工程",
        price: 280,
        stock: 0,
        waiting: 0
    },
    {
        id: "B003",
        title: "電子學",
        category: "電機工程",
        price: 320,
        stock: 1,
        waiting: 0
    },
    {
        id: "B004",
        title: "Python 程式設計",
        category: "程式設計",
        price: 250,
        stock: 4,
        waiting: 0
    }
];

// ==========================================
// 資料讀取與儲存
// ==========================================

function loadLocalData() {
    try {
        const savedData = localStorage.getItem(STORAGE_KEY);

        if (savedData) {
            const parsed = JSON.parse(savedData);

            if (
                Array.isArray(parsed.books) &&
                Array.isArray(parsed.queues)
            ) {
                booksCache = parsed.books;
                return;
            }
        }
    } catch (error) {
        console.error("讀取展示資料失敗：", error);
    }

    booksCache = structuredClone(initialBooks);
    saveLocalData();
}

function saveLocalData() {
    const data = {
        books: booksCache,
        queues: getQueues()
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function getQueues() {
    try {
        const savedData = localStorage.getItem(STORAGE_KEY);

        if (!savedData) return [];

        const parsed = JSON.parse(savedData);

        return Array.isArray(parsed.queues)
            ? parsed.queues
            : [];

    } catch {
        return [];
    }
}

function getQueue(bookId) {
    return getQueues().find(item => item.bookId === bookId)?.people || [];
}

function updateQueue(bookId, people) {
    const queues = getQueues();
    const index = queues.findIndex(item => item.bookId === bookId);

    if (index >= 0) {
        queues[index].people = people;
    } else {
        queues.push({
            bookId,
            people
        });
    }

    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
            books: booksCache,
            queues
        })
    );
}

// ==========================================
// 提示訊息
// ==========================================

function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 2800);
}

// ==========================================
// 載入書籍
// ==========================================

function loadBooks() {
    booksCache.forEach(book => {
        book.waiting = getQueue(book.id).length;
    });

    displayBooks(booksCache);
}

// ==========================================
// 顯示書籍卡片
// ==========================================

function displayBooks(bookData) {
    bookList.innerHTML = "";

    bookCount.textContent = `共 ${bookData.length} 本書籍`;

    if (bookData.length === 0) {
        bookList.innerHTML =
            '<p class="empty-message">找不到符合條件的書籍。</p>';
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
        waitingValue.textContent = getQueue(book.id).length;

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

// ==========================================
// 搜尋書籍
// ==========================================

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

// ==========================================
// 加入候補
// ==========================================

function joinQueue(bookId) {
    const buyerName = prompt("請輸入你的姓名：");

    if (buyerName === null) return;

    const name = buyerName.trim();

    if (!name) {
        showToast("姓名不能為空白。");
        return;
    }

    const book = booksCache.find(item => item.id === bookId);

    if (!book) {
        showToast("找不到這本書。");
        return;
    }

    const people = getQueue(bookId);

    if (people.some(person => person.name === name)) {
        showToast("你已經在這本書的候補名單中。");
        return;
    }

    people.push({
        name,
        joinedAt: new Date().toISOString()
    });

    updateQueue(bookId, people);

    showToast(`${name} 已加入候補，順位第 ${people.length} 位。`);

    loadBooks();
    showQueue(bookId);
}

// ==========================================
// 查看候補名單
// ==========================================

function showQueue(bookId) {
    const book = booksCache.find(item => item.id === bookId);

    if (!book) return;

    currentQueueBookId = bookId;

    const people = getQueue(bookId);

    queueTitle.textContent = `${book.title}－候補名單`;
    queueList.innerHTML = "";

    if (people.length === 0) {
        queueList.innerHTML =
            '<p class="empty-message">目前沒有候補者。</p>';
    } else {
        people.forEach((person, index) => {
            const item = document.createElement("div");
            item.className = "queue-item";

            const personInfo = document.createElement("div");
            personInfo.className = "queue-person";

            const number = document.createElement("span");
            number.className = "queue-number";
            number.textContent = index + 1;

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
}

// ==========================================
// 取消候補
// ==========================================

function cancelQueue(bookId, buyerName) {
    const confirmed = confirm(
        `確定要取消 ${buyerName} 的候補資格嗎？`
    );

    if (!confirmed) return;

    const people = getQueue(bookId);
    const index = people.findIndex(person => person.name === buyerName);

    if (index < 0) {
        showToast("找不到這位候補者。");
        return;
    }

    people.splice(index, 1);

    updateQueue(bookId, people);

    showToast(`${buyerName} 已取消候補。`);

    loadBooks();
    showQueue(bookId);
}

// ==========================================
// 賣家釋出庫存與 FIFO 自動媒合
// ==========================================

function releaseStock(bookId) {
    const book = booksCache.find(item => item.id === bookId);

    if (!book) {
        showToast("找不到這本書。");
        return;
    }

    const confirmed = confirm(
        `確定要釋出「${book.title}」的庫存嗎？`
    );

    if (!confirmed) return;

    // 釋出一本庫存
    book.stock += 1;

    const people = getQueue(bookId);

    // 如果有候補者，依 FIFO 媒合第一位
    if (people.length > 0) {
        const matchedPerson = people.shift();

        book.stock -= 1;

        updateQueue(bookId, people);

        saveLocalData();

        showToast(
            `FIFO 媒合成功！${matchedPerson.name} 取得「${book.title}」。`
        );
    } else {
        saveLocalData();
        showToast(`「${book.title}」庫存已增加 1 本。`);
    }

    loadBooks();

    if (currentQueueBookId === bookId) {
        showQueue(bookId);
    }
}

// ==========================================
// 關閉候補名單
// ==========================================

closeQueueButton.addEventListener("click", () => {
    queuePanel.classList.add("hidden");
    currentQueueBookId = null;
});

// ==========================================
// 初始化網站
// ==========================================

loadLocalData();
loadBooks();

console.log("NKUST 二手教科書交換平台：靜態展示版已啟動。");
