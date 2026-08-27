export const weddingData = {
  couple: {
    groomEn: 'M. Awais Bilal Khan',
    groomUr:'محمد اویس بلال خان',
    brideEn: 'Maham Imtiaz',
    brideUr:'ماہم امتیاز',
    fullNamesEn: 'Maham Imtiaz weds M. Awais Bilal Khan',
    fullNamesUr:' ماہم امتیاز رشتہ ازدواج میں منسلک ہوئیں محمد اویس بلال خان سے',
  },
  events: [
    {
      id: 'mayo',
      titleEn: 'Mayo',
      titleUr: 'میوں',
      date: 'October 8, 2026',
      time: '7:00 PM',
      venueEn: 'At Their Residence',
      venueUr: 'ان کی رہائش گاہ پر',
    },
    {
      id: 'mehendi',
      titleEn: 'Mehendi',
      titleUr: 'مہندی',
      date: 'October 9, 2026',
      time: '7:00 PM',
      venueEn: 'At Their Residence',
      venueUr: 'ان کی رہائش گاہ پر',
    },
    {
      id: 'wedding',
      titleEn: 'Barat',
      titleUr: 'بارات',
      date: 'October 10, 2026',
      time: '6:00 PM',
      venueEn: 'Taj Mahal Marquee, Faisalabad',
      venueUr: 'تاج محل مارکی، فیصل آباد',
    },
    {
      id: 'reception',
      titleEn: 'Walima',
      titleUr: 'ولیمہ',
      date: 'October 11, 2026',
      time: '6:00 PM',
      venueEn: 'Hotel, Dijkot',
      venueUr: 'ہوٹل، ڈجکوٹ',
    },
  ],
  // ISO string with an explicit UTC+5 (Pakistan Standard Time) offset so the
  // countdown is correct no matter what timezone the guest's browser is in.
  weddingDateTimeISO: '2026-10-10T18:00:00+05:00',
  weddingDate: 'October 10, 2026',
  weddingTime: '6:00 PM',
  rsvpDeadlineISO: '2026-10-01T00:00:00+05:00',
  venue: {
    name: 'Taj Mahal Marquee',
    address: 'Near GO Petrol Pump, Sumandri Road, Faisalabad',
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=Taj+Mahal+Marquee+Sumandri+Road+Faisalabad',
    // Query-based embed (rather than a hand-built place-id hash) so it
    // reliably resolves to the actual venue instead of a generic city pin.
    embedUrl:
      'https://www.google.com/maps?q=Taj+Mahal+Marquee+Sumandri+Road+Faisalabad&output=embed',
  },
  blessing: {
    en: 'May Almighty Allah grant this couple a life filled with love, happiness, and countless blessings. — Ameen —',
    ur: 'اللہ تعالیٰ اس جوڑے کو محبت، خوشی اور بے شمار برکتوں سے بھری زندگی عطا فرمائے۔ — آمین —',
  },
};

// ============ URDU DATE/TIME HELPERS ============
// The date card, scratch-reveal card, countdown tiles and event list all
// display dates/times built from JS `Date` objects or plain "October 8,
// 2026" / "7:00 PM" strings that were always formatted in English,
// regardless of the language toggle. These map/convert them to Urdu so
// switching languages actually changes every line, not just the labels.
export const urduWeekdays = {
  Sunday: 'اتوار',
  Monday: 'پیر',
  Tuesday: 'منگل',
  Wednesday: 'بدھ',
  Thursday: 'جمعرات',
  Friday: 'جمعہ',
  Saturday: 'ہفتہ',
};

export const urduMonths = {
  January: 'جنوری',
  February: 'فروری',
  March: 'مارچ',
  April: 'اپریل',
  May: 'مئی',
  June: 'جون',
  July: 'جولائی',
  August: 'اگست',
  September: 'ستمبر',
  October: 'اکتوبر',
  November: 'نومبر',
  December: 'دسمبر',
};

const URDU_DIGIT_MAP = {
  0: '۰', 1: '۱', 2: '۲', 3: '۳', 4: '۴',
  5: '۵', 6: '۶', 7: '۷', 8: '۸', 9: '۹',
};

// "2026" / 10 / "08" -> "۲۰۲۶" / "۱۰" / "۰۸"
export function toUrduDigits(value) {
  return String(value).replace(/[0-9]/g, (d) => URDU_DIGIT_MAP[d]);
}

// "7:00 PM" -> "۷:۰۰ شام"
export function translateTimeToUrdu(timeStr) {
  return toUrduDigits(timeStr)
    .replace('PM', 'شام')
    .replace('AM', 'صبح');
}

// "October 8, 2026" -> "۸ اکتوبر ۲۰۲۶"
export function translateDateStringToUrdu(dateStr) {
  const match = dateStr.match(/^([A-Za-z]+)\s+(\d{1,2}),\s+(\d{4})$/);
  if (!match) return dateStr;
  const [, month, day, year] = match;
  const monthUr = urduMonths[month] || month;
  return `${toUrduDigits(day)} ${monthUr} ${toUrduDigits(year)}`;
}

// Moved out of the component body: this object was previously re-created on
// every single render of <WeddingInvitation />, including every tick of the
// countdown timer.
export const translations = {
  happyWedding: { en: 'Happy Wedding', ur: 'شادی مبارک' },
  heroInvite: {
    en: 'With hearts full of gratitude to Allah, our families joyfully invite you to',
    ur: 'اللہ کے شکر گزار دلوں کے ساتھ، ہمارے خاندان خوشی سے آپ کو مدعو کرتے ہیں',
  },
  atTime: { en: 'AT', ur: 'بوقت' },
  scratchEyebrow: { en: 'A Little Surprise', ur: 'ایک چھوٹی سی حیرت' },
  scratchTitle: { en: 'Scratch to Reveal Our Date', ur: 'کھرچ کر ہماری ڈیٹ  کے بارے میں جانیں۔' },
  scratchSubtitle: {
    en: 'Use your finger or mouse to gently uncover the day we begin forever.',
    ur: 'اپنی انگلی یا ماؤس سے آہستہ آہستہ اس دن کو ظاہر کریں جب ہم ہمیشہ کے لیے ساتھ ہوں گے۔',
  },
  saveTheDate: { en: 'Save The Date', ur: 'یہ تاریخ محفوظ کریں' },
  percentRevealed: { en: '{pct}% revealed', ur: '{pct}% ظاہر ہوا' },
  keepScratching: {
    en: 'Keep scratching to reveal it fully...',
    ur: 'مکمل طور پر ظاہر کرنے کے لیے کھرچتے رہیں...',
  },
  footerExcited: {
    en: "We can't wait to celebrate with you!",
    ur: 'ہم آپ کے ساتھ جشن منانے کے منتظر ہیں!',
  },
  namePlaceholder: { en: 'e.g Ali', ur: 'مثال کے طور پر: علی' },
  blessing: { en: weddingData.blessing.en, ur: weddingData.blessing.ur },
  countingDown: { en: 'Days Left', ur: 'باقی دن' },
  days: { en: 'Days', ur: 'دن' },
  hours: { en: 'Hours', ur: 'گھنٹے' },
  minutes: { en: 'Minutes', ur: 'منٹ' },
  secs: { en: 'Secs', ur: 'سیکنڈ' },
  events: { en: 'Events', ur: 'تقریبات' },
  fourCelebrations: { en: 'Four Days, Four Celebrations', ur: 'چار دن، چار تقریبات' },
  rsvp: { en: 'RSVP', ur: 'جواب دیں' },
  pleaseRespond: { en: 'Please respond by October 1, 2026', ur: 'براہ کرم یکم اکتوبر 2026 تک جواب دیں' },
  yourName: { en: 'Your Name', ur: 'آپ کا نام' },
  guestCount: { en: 'Number of Guests', ur: 'مہمانوں کی تعداد' },
  attending: { en: 'Will you be attending?', ur: 'کیا آپ تشریف لائیں گے؟' },
  yes: { en: 'Yes', ur: 'جی ہاں' },
  no: { en: 'No', ur: 'نہیں' },
  message: { en: 'Message for the couple', ur: 'جوڑے کے لیے پیغام' },
  sendRsvp: { en: 'Send RSVP', ur: 'جواب بھیجیں' },
  submitting: { en: 'Sending…', ur: 'بھیجا جا رہا ہے…' },
  thanksForResponding: { en: 'Thank you for your response!', ur: 'آپ کے جواب کا شکریہ!' },
  weLookForward: { en: 'We look forward to celebrating with you.', ur: 'ہم آپ کے ساتھ جشن منانے کے منتظر ہیں۔' },
  viewVenue: { en: 'View Venue on Google Maps', ur: 'گوگل میپس پر مقام دیکھیں' },
  venueLocation: { en: 'Venue Location', ur: 'مقام کا پتہ' },
  guestMessages: { en: 'Guest Messages', ur: 'مہمانوں کے پیغامات' },
  yourMessage: { en: 'Your message', ur: 'آپ کا پیغام' },
  sendMessage: { en: 'Send Message', ur: 'پیغام بھیجیں' },
  messageSent: { en: 'Your message has been sent!', ur: 'آپ کا پیغام بھیج دیا گیا ہے!' },
  blessingsWall: { en: 'Blessings Wall', ur: 'دعاؤں کی دیوار' },
  yourBlessing: { en: 'Your blessing', ur: 'آپ کی دعا' },
  sendBlessing: { en: 'Send Blessing', ur: 'دعا بھیجیں' },
  blessingSent: { en: 'Your blessing has been added!', ur: 'آپ کی دعا شامل کر دی گئی ہے!' },
  footerBlessing: { en: 'May your love story be as beautiful as this day.', ur: 'آپ کی محبت کی کہانی اس دن کی طرح خوبصورت ہو۔' },
  loadingMessages: { en: 'Loading messages…', ur: 'پیغامات لوڈ ہو رہے ہیں…' },
  loadingBlessings: { en: 'Loading blessings…', ur: 'دعائیں لوڈ ہو رہی ہیں…' },
  guestLimitError: { en: 'Number of guests must be between 1 and 10', ur: 'مہمانوں کی تعداد 1 سے 10 کے درمیان ہونی چاہیے' },
  genericError: { en: 'Something went wrong. Please try again.', ur: 'کچھ غلط ہو گیا۔ براہ کرم دوبارہ کوشش کریں۔' },
};
