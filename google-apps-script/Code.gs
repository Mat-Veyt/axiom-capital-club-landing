/**
 * Axiom Capital Club — приём заявок с лендинга в Google Таблицу.
 *
 * Быстрый старт:
 * 1. Создайте Google Таблицу.
 * 2. Расширения → Apps Script.
 * 3. Удалите код по умолчанию и вставьте этот файл.
 * 4. Разверните: «Развернуть» → «Новое развёртывание» → тип «Веб-приложение».
 *    - Запуск от имени: «Я»
 *    - Доступ: «Все»
 * 5. Скопируйте URL, который заканчивается на /exec.
 * 6. Вставьте его в lead-form.js → GOOGLE_SHEETS_ENDPOINT.
 *
 * Важно: Apps Script не отдаёт CORS-заголовки. Сайт отправляет POST
 * в режиме no-cors, поэтому браузер не может прочитать ответ. Если
 * запись не появилась в таблице, проверьте «Выполнения» в Apps Script.
 */

/* Если скрипт создан не из таблицы, укажите ID таблицы. */
var SPREADSHEET_ID = "";

var SHEET_NAME = "Заявки";
var HEADERS = [
  "Дата",
  "Имя",
  "Телефон",
  "Тариф",
  "Комментарий",
  "Источник",
  "Страница"
];

function doPost(e) {
  var lock = LockService.getScriptLock();
  var locked = false;

  try {
    lock.waitLock(10000);
    locked = true;

    var payload = parsePayload_(e) || {};

    // Honeypot: боты заполняют скрытое поле, люди — нет.
    if (String(payload.website || "").trim()) {
      return json_({ ok: true, skipped: true });
    }

    var name = safeValue_(payload.name, 80);
    var phone = safeValue_(payload.phone, 25);
    var tariff = safeValue_(payload.tariff, 120);

    if (!name || !phone || !tariff) {
      return json_({
        ok: false,
        error: "Required fields are missing: name, phone, tariff"
      });
    }

    var comment = safeValue_(payload.comment, 1000);
    var source = safeValue_(payload.source, 200) || "landing";
    var page = safeValue_(payload.page, 500);

    var spreadsheet = SPREADSHEET_ID
      ? SpreadsheetApp.openById(SPREADSHEET_ID)
      : SpreadsheetApp.getActiveSpreadsheet();

    if (!spreadsheet) {
      throw new Error("Spreadsheet not found. Set SPREADSHEET_ID.");
    }

    var sheet = spreadsheet.getSheetByName(SHEET_NAME);

    if (!sheet) {
      sheet = spreadsheet.insertSheet(SHEET_NAME);
    }

    if (sheet.getLastRow() === 0) {
      sheet.appendRow(HEADERS);
      sheet
        .getRange(1, 1, 1, HEADERS.length)
        .setFontWeight("bold")
        .setBackground("#100d17")
        .setFontColor("#f4f0e8");
      sheet.setFrozenRows(1);
      sheet.autoResizeColumns(1, HEADERS.length);
    }

    sheet.appendRow([
      new Date(),
      name,
      phone,
      tariff,
      comment,
      source,
      page
    ]);

    var row = sheet.getLastRow();
    sheet.getRange(row, 1).setNumberFormat("dd.MM.yyyy HH:mm:ss");

    return json_({ ok: true });
  } catch (error) {
    console.error(error);
    return json_({ ok: false, error: String(error) });
  } finally {
    if (locked) {
      lock.releaseLock();
    }
  }
}

function doGet() {
  return json_({
    ok: true,
    message: "Axiom Capital Club lead endpoint is alive"
  });
}

function parsePayload_(e) {
  if (!e) return {};

  if (e.postData && e.postData.contents) {
    try {
      return JSON.parse(e.postData.contents);
    } catch (error) {
      // Если пришла обычная HTML-форма, используем e.parameter.
    }
  }

  return e.parameter || {};
}

function safeValue_(value, maxLength) {
  var text = String(value == null ? "" : value).trim();

  if (maxLength) {
    text = text.slice(0, maxLength);
  }

  // Защита от формул в Google Sheets (=, +, -, @, tab, CR).
  if (/^[=+\-@\t\r]/.test(text)) {
    text = "'" + text;
  }

  return text;
}

function json_(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
