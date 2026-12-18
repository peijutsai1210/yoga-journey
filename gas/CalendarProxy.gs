/**
 * Yoga Journey — Optional Free Google Calendar Read-Only Schedule Proxy (Google Apps Script)
 *
 * 僅讀取個人 Google Calendar 中符合瑜伽關鍵字的預定課程，絕不寫入日曆，亦絕不自動將預定課程視為已完成練習。
 *
 * 部署方式（免費）：
 * 1. 前往 https://script.google.com 新增專案，貼上本檔內容。
 * 2. 先執行一次 initialSetup()，從執行記錄複製產生的個人 API_TOKEN（儲存於 Script Properties，絕不寫死在程式碼）。
 * 3. 點擊「部署 → 新增部署 → 網頁應用程式」，執行身分選「我」，存取權選「所有人」（由 API_TOKEN 保護）。
 * 4. 將產生的網址與 API_TOKEN 貼入 Yoga Journey「設定 → Google Calendar 唯讀代理」即可使用。
 */

function initialSetup() {
  var props = PropertiesService.getScriptProperties();
  var token = props.getProperty('API_TOKEN');
  if (!token) {
    token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 16);
    props.setProperty('API_TOKEN', token);
  }
  Logger.log('Your private Yoga Calendar API_TOKEN: ' + token);
}

function doGet(e) {
  var props = PropertiesService.getScriptProperties();
  var expected = props.getProperty('API_TOKEN');
  var provided = (e && e.parameter && e.parameter.token) ? String(e.parameter.token) : '';
  if (!expected || provided !== expected) {
    return jsonResponse({ ok: false, error: 'Unauthorized' });
  }

  var now = new Date();
  var start = new Date(now.getTime() - 14 * 86400000);
  var end = new Date(now.getTime() + 60 * 86400000);
  var keywords = ['瑜伽', '瑜珈', 'yoga'];

  var events = CalendarApp.getDefaultCalendar().getEvents(start, end);
  var results = [];
  for (var i = 0; i < events.length; i++) {
    var ev = events[i];
    var title = ev.getTitle() || '';
    var lower = title.toLowerCase();
    var matched = keywords.some(function (k) { return lower.indexOf(k) !== -1; });
    if (!matched) continue;

    var st = ev.getStartTime();
    var en = ev.getEndTime();
    var mins = Math.max(15, Math.round((en.getTime() - st.getTime()) / 60000));
    results.push({
      id: ev.getId(),
      date: Utilities.formatDate(st, 'Asia/Taipei', 'yyyy-MM-dd'),
      startTime: Utilities.formatDate(st, 'Asia/Taipei', 'HH:mm'),
      durationMinutes: mins,
      title: title,
      location: ev.getLocation() || '',
      status: 'scheduled'
    });
  }

  return jsonResponse({ ok: true, count: results.length, events: results });
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
