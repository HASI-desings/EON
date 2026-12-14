/** English + Urdu strings shared by every app. Urdu renders RTL in Noto Nastaliq Urdu. */
export type Locale = 'en' | 'ur'
export const isRTL = (l: Locale) => l === 'ur'

const en = {
  appTagline: 'Narowal ki apni app',
  chooseLanguage: 'Choose your language', continue: 'Continue', next: 'Next', skip: 'Skip', back: 'Back', done: 'Done', save: 'Save', cancel: 'Cancel', retry: 'Try again', close: 'Close', confirm: 'Confirm', loading: 'Loading…', search: 'Search', seeAll: 'See all', edit: 'Edit', remove: 'Remove', add: 'Add', yes: 'Yes', no: 'No',
  intro1Title: 'Food from Narowal’s best kitchens', intro1Body: 'Karahi, burgers, mithai — from restaurants you already love.',
  intro2Title: 'Live tracking, real riders', intro2Body: 'Each restaurant’s own rider brings your order. Watch them on the map.',
  intro3Title: 'Pay cash on delivery', intro3Body: 'No card needed. Narowal, Shakargarh and Zafarwal.',
  getStarted: 'Get started',
  loginTitle: 'Enter your mobile number', loginBody: 'We’ll send you a 6-digit code.', phonePlaceholder: '0300 1234567', sendCode: 'Send code',
  otpTitle: 'Enter the code', otpBody: 'Sent to {phone}', verify: 'Verify', devOtpHint: 'Development mode: use 123456', wrongCode: 'That code didn’t work. Try again.',
  deliverTo: 'Deliver to', setLocation: 'Set your location', useGps: 'Use my current location', pickArea: 'Or pick your area', landmark: 'Landmark', landmarkPlaceholder: 'e.g. near Jamia Masjid', houseStreet: 'House / street', saveAddress: 'Save address', home: 'Home', work: 'Work', other: 'Other', addresses: 'Saved addresses', addAddress: 'Add address', movePin: 'Move the map to place the pin',
  food: 'Food', mart: 'Mart', services: 'Services', comingSoon: 'Coming soon', tooFar: 'Too far to deliver', notifyMe: 'Notify me', notified: 'We’ll let you know!',
  martTeaser: 'Groceries, sabzi and pharmacy — delivered in minutes.', servicesTeaser: 'Plumbers, electricians and more — name your price.',
  finderButton: 'Not sure what to eat?', finderButtonSub: 'Ask the Food Finder',
  featured: 'Featured', topRated: 'Top rated', nearYou: 'Near you', fastDelivery: 'Fast delivery', deals: 'Deals', orderAgain: 'Order again',
  open: 'Open', closed: 'Closed', busy: 'Busy', min: 'min', deliveryFee: 'Delivery fee', freeDelivery: 'Free delivery', reviews: 'reviews', minOrder: 'Min. order',
  searchPlaceholder: 'Search restaurants or dishes', recentSearches: 'Recent searches', clear: 'Clear', filters: 'Filters', cuisine: 'Cuisine', rating: 'Rating', priceLevel: 'Price', deliveryTime: 'Delivery time', offers: 'Offers', apply: 'Apply', noResults: 'Nothing found. Try another word.',
  menu: 'Menu', info: 'Info', hours: 'Opening hours', popular: 'Popular', soldOut: 'Sold out', favorite: 'Favorite', ratingBreakdown: 'Ratings',
  size: 'Size', addons: 'Add-ons', spice: 'Spice level', mild: 'Mild', medium: 'Medium', hot: 'Hot', instructions: 'Special instructions', instructionsPlaceholder: 'e.g. less oil', addToCart: 'Add to cart',
  cart: 'Cart', viewCart: 'View cart', checkout: 'Checkout', clearCartTitle: 'Start a new cart?', clearCartBody: 'Your cart has items from {name}. Clear it and add this item?', clearCart: 'Clear cart',
  subtotal: 'Subtotal', platformFee: 'Platform fee', discount: 'Discount', credit: 'EON credit', total: 'Total', promoCode: 'Promo code', applyPromo: 'Apply', promoInvalid: 'This code is not valid', useCredit: 'Use my credit',
  noteRestaurant: 'Note for the restaurant', noteRider: 'Note for the rider', payment: 'Payment', cod: 'Cash on Delivery', jazzcash: 'JazzCash', easypaisa: 'Easypaisa',
  deliveryTimeNow: 'Deliver now', scheduleLater: 'Schedule for later', placeOrder: 'Place order', belowMinimum: 'Add {amount} more to reach the minimum order',
  status_placed: 'Placed', status_accepted: 'Accepted', status_preparing: 'Preparing', status_ready: 'Ready', status_picked_up: 'Picked up', status_on_the_way: 'On the way', status_delivered: 'Delivered', status_rejected: 'Rejected', status_cancelled: 'Cancelled',
  trackTitle_placed: 'Waiting for the restaurant', trackTitle_accepted: 'Order accepted', trackTitle_preparing: 'Your food is being prepared', trackTitle_ready: 'Ready — rider picking up soon', trackTitle_picked_up: 'Rider picked up your order', trackTitle_on_the_way: 'On the way to you', trackTitle_delivered: 'Delivered. Enjoy!', trackTitle_rejected: 'The restaurant couldn’t take this order', trackTitle_cancelled: 'Order cancelled',
  eta: 'ETA', callRider: 'Call rider', chat: 'Chat', chatRestaurant: 'Chat with restaurant', chatRider: 'Chat with rider', typeMessage: 'Type a message', send: 'Send',
  cancelOrder: 'Cancel order', cancelConfirm: 'Cancel this order?', rateOrder: 'Rate your order', rateFood: 'How was the food?', rateRider: 'How was the rider?', addPhoto: 'Add photo', comment: 'Comment', submit: 'Submit', thanks: 'Shukriya!',
  orders: 'Orders', active: 'Active', past: 'Past', reorder: 'Reorder', receipt: 'Receipt', reportIssue: 'Report an issue', issueSent: 'We received your report. Our team will contact you.',
  profile: 'Profile', favorites: 'Favorites', inbox: 'Notifications', referFriend: 'Refer a friend', referBody: 'Share your code. You both get Rs 100 credit on their first order.', faq: 'FAQ', support: 'WhatsApp support', language: 'Language', logout: 'Log out', creditBalance: 'Credit balance',
  offline: 'You’re offline — showing saved data', backOnline: 'Back online', somethingWrong: 'Something went wrong', emptyOrders: 'No orders yet', emptyFavorites: 'No favorites yet', emptyInbox: 'No notifications yet',
  finderHello: 'Assalam o Alaikum! What are you craving?', fastFood: 'Fast Food', desi: 'Desi', dessert: 'Dessert', finderPickTypes: 'Nice! Pick one or more:', findFood: 'Find food', startOver: 'Start over',
  finderResults: 'Here’s what I found', finderNone: 'Nothing matches right now — sorry! These are available:', finderNoGroup: 'Nothing in this group is available near you right now.', matches: 'matches',
  riderEnterCode: 'Enter your rider code', riderCodeBody: 'Your restaurant gave you a code like EON-7KQ2-91XD.', joinAsRider: 'Join', codeInvalid: 'This code is invalid, used or expired.', tooManyAttempts: 'Too many attempts. Try again later.',
  activeOrders: 'Active', completed: 'Completed', earnings: 'Earnings', cashHandover: 'Cash to hand over', noActive: 'No active deliveries. New ones appear here.', amountToCollect: 'Collect', navigate: 'Navigate', callCustomer: 'Call customer',
  pickedUp: 'Picked up', onTheWay: 'On the way', markDelivered: 'Delivered', confirmCash: 'Confirm cash collected', cashCollected: 'I collected {amount} in cash', today: 'Today', week: 'This week', month: 'This month', deliveries: 'Deliveries',
  locationWhy: 'EON shares your location with the customer only while you carry their order, and stops right after delivery.', allowLocation: 'Allow location', signedOut: 'You were signed out by your restaurant.',
  newAssignment: 'New delivery assigned',
} as const
export type I18nKey = keyof typeof en

const ur: Record<I18nKey, string> = {
  appTagline: 'نارووال کی اپنی ایپ',
  chooseLanguage: 'اپنی زبان منتخب کریں', continue: 'جاری رکھیں', next: 'آگے', skip: 'چھوڑیں', back: 'واپس', done: 'مکمل', save: 'محفوظ کریں', cancel: 'منسوخ', retry: 'دوبارہ کوشش کریں', close: 'بند کریں', confirm: 'تصدیق', loading: 'لوڈ ہو رہا ہے…', search: 'تلاش', seeAll: 'سب دیکھیں', edit: 'ترمیم', remove: 'ہٹائیں', add: 'شامل کریں', yes: 'ہاں', no: 'نہیں',
  intro1Title: 'نارووال کے بہترین کچن کا کھانا', intro1Body: 'کڑاہی، برگر، مٹھائی — آپ کے پسندیدہ ریستورانوں سے۔',
  intro2Title: 'لائیو ٹریکنگ، اصلی رائیڈر', intro2Body: 'ہر ریستوران کا اپنا رائیڈر آپ کا آرڈر لاتا ہے۔ نقشے پر دیکھیں۔',
  intro3Title: 'کیش آن ڈیلیوری', intro3Body: 'کارڈ کی ضرورت نہیں۔ نارووال، شکرگڑھ اور ظفروال۔',
  getStarted: 'شروع کریں',
  loginTitle: 'اپنا موبائل نمبر درج کریں', loginBody: 'ہم آپ کو 6 ہندسوں کا کوڈ بھیجیں گے۔', phonePlaceholder: '0300 1234567', sendCode: 'کوڈ بھیجیں',
  otpTitle: 'کوڈ درج کریں', otpBody: '{phone} پر بھیجا گیا', verify: 'تصدیق کریں', devOtpHint: 'ڈیولپمنٹ موڈ: 123456 استعمال کریں', wrongCode: 'کوڈ درست نہیں۔ دوبارہ کوشش کریں۔',
  deliverTo: 'ڈیلیوری', setLocation: 'اپنا مقام منتخب کریں', useGps: 'میرا موجودہ مقام', pickArea: 'یا اپنا علاقہ چنیں', landmark: 'نشانی', landmarkPlaceholder: 'مثلاً جامع مسجد کے قریب', houseStreet: 'گھر / گلی', saveAddress: 'پتہ محفوظ کریں', home: 'گھر', work: 'دفتر', other: 'دیگر', addresses: 'محفوظ پتے', addAddress: 'نیا پتہ', movePin: 'پن لگانے کے لیے نقشہ ہلائیں',
  food: 'کھانا', mart: 'مارٹ', services: 'سروسز', comingSoon: 'جلد آ رہا ہے', tooFar: 'ڈیلیوری کے لیے بہت دور', notifyMe: 'مجھے بتائیں', notified: 'ہم آپ کو بتائیں گے!',
  martTeaser: 'گروسری، سبزی اور فارمیسی — منٹوں میں۔', servicesTeaser: 'پلمبر، الیکٹریشن اور مزید — اپنی قیمت لگائیں۔',
  finderButton: 'کیا کھائیں، سمجھ نہیں آ رہا؟', finderButtonSub: 'فوڈ فائنڈر سے پوچھیں',
  featured: 'نمایاں', topRated: 'بہترین ریٹنگ', nearYou: 'آپ کے قریب', fastDelivery: 'تیز ڈیلیوری', deals: 'ڈیلز', orderAgain: 'دوبارہ آرڈر',
  open: 'کھلا', closed: 'بند', busy: 'مصروف', min: 'منٹ', deliveryFee: 'ڈیلیوری فیس', freeDelivery: 'مفت ڈیلیوری', reviews: 'ریویوز', minOrder: 'کم از کم آرڈر',
  searchPlaceholder: 'ریستوران یا ڈش تلاش کریں', recentSearches: 'حالیہ تلاش', clear: 'صاف کریں', filters: 'فلٹرز', cuisine: 'کھانے کی قسم', rating: 'ریٹنگ', priceLevel: 'قیمت', deliveryTime: 'ڈیلیوری وقت', offers: 'آفرز', apply: 'لاگو کریں', noResults: 'کچھ نہیں ملا۔ کوئی اور لفظ آزمائیں۔',
  menu: 'مینو', info: 'معلومات', hours: 'اوقات', popular: 'مقبول', soldOut: 'ختم', favorite: 'پسندیدہ', ratingBreakdown: 'ریٹنگز',
  size: 'سائز', addons: 'اضافی', spice: 'مرچ', mild: 'ہلکی', medium: 'درمیانی', hot: 'تیز', instructions: 'خصوصی ہدایات', instructionsPlaceholder: 'مثلاً کم تیل', addToCart: 'کارٹ میں ڈالیں',
  cart: 'کارٹ', viewCart: 'کارٹ دیکھیں', checkout: 'چیک آؤٹ', clearCartTitle: 'نئی کارٹ شروع کریں؟', clearCartBody: 'آپ کی کارٹ میں {name} کی چیزیں ہیں۔ انہیں ہٹا کر یہ ڈالیں؟', clearCart: 'کارٹ خالی کریں',
  subtotal: 'ذیلی کل', platformFee: 'پلیٹ فارم فیس', discount: 'رعایت', credit: 'ای او این کریڈٹ', total: 'کل', promoCode: 'پرومو کوڈ', applyPromo: 'لگائیں', promoInvalid: 'یہ کوڈ درست نہیں', useCredit: 'میرا کریڈٹ استعمال کریں',
  noteRestaurant: 'ریستوران کے لیے نوٹ', noteRider: 'رائیڈر کے لیے نوٹ', payment: 'ادائیگی', cod: 'کیش آن ڈیلیوری', jazzcash: 'جاز کیش', easypaisa: 'ایزی پیسہ',
  deliveryTimeNow: 'ابھی ڈیلیور کریں', scheduleLater: 'بعد کے لیے', placeOrder: 'آرڈر دیں', belowMinimum: 'کم از کم آرڈر کے لیے {amount} مزید شامل کریں',
  status_placed: 'آرڈر ہوا', status_accepted: 'قبول', status_preparing: 'تیار ہو رہا ہے', status_ready: 'تیار', status_picked_up: 'اٹھا لیا', status_on_the_way: 'راستے میں', status_delivered: 'پہنچ گیا', status_rejected: 'مسترد', status_cancelled: 'منسوخ',
  trackTitle_placed: 'ریستوران کا انتظار ہے', trackTitle_accepted: 'آرڈر قبول ہو گیا', trackTitle_preparing: 'آپ کا کھانا تیار ہو رہا ہے', trackTitle_ready: 'تیار — رائیڈر جلد اٹھائے گا', trackTitle_picked_up: 'رائیڈر نے آرڈر اٹھا لیا', trackTitle_on_the_way: 'آپ کی طرف آ رہا ہے', trackTitle_delivered: 'پہنچ گیا۔ مزے کریں!', trackTitle_rejected: 'ریستوران یہ آرڈر نہیں لے سکا', trackTitle_cancelled: 'آرڈر منسوخ',
  eta: 'متوقع وقت', callRider: 'رائیڈر کو کال', chat: 'چیٹ', chatRestaurant: 'ریستوران سے بات', chatRider: 'رائیڈر سے بات', typeMessage: 'پیغام لکھیں', send: 'بھیجیں',
  cancelOrder: 'آرڈر منسوخ کریں', cancelConfirm: 'یہ آرڈر منسوخ کریں؟', rateOrder: 'آرڈر کو ریٹ کریں', rateFood: 'کھانا کیسا تھا؟', rateRider: 'رائیڈر کیسا تھا؟', addPhoto: 'تصویر', comment: 'تبصرہ', submit: 'جمع کریں', thanks: 'شکریہ!',
  orders: 'آرڈرز', active: 'جاری', past: 'پرانے', reorder: 'دوبارہ آرڈر', receipt: 'رسید', reportIssue: 'مسئلہ رپورٹ کریں', issueSent: 'آپ کی رپورٹ مل گئی۔ ہماری ٹیم رابطہ کرے گی۔',
  profile: 'پروفائل', favorites: 'پسندیدہ', inbox: 'اطلاعات', referFriend: 'دوست کو بلائیں', referBody: 'اپنا کوڈ شیئر کریں۔ پہلے آرڈر پر دونوں کو 100 روپے کریڈٹ۔', faq: 'سوالات', support: 'واٹس ایپ سپورٹ', language: 'زبان', logout: 'لاگ آؤٹ', creditBalance: 'کریڈٹ بیلنس',
  offline: 'آپ آف لائن ہیں — محفوظ ڈیٹا دکھایا جا رہا ہے', backOnline: 'دوبارہ آن لائن', somethingWrong: 'کچھ غلط ہو گیا', emptyOrders: 'ابھی کوئی آرڈر نہیں', emptyFavorites: 'ابھی کوئی پسندیدہ نہیں', emptyInbox: 'ابھی کوئی اطلاع نہیں',
  finderHello: 'السلام علیکم! آج کیا کھانے کا دل ہے؟', fastFood: 'فاسٹ فوڈ', desi: 'دیسی', dessert: 'میٹھا', finderPickTypes: 'زبردست! ایک یا زیادہ چنیں:', findFood: 'کھانا ڈھونڈیں', startOver: 'نئے سرے سے',
  finderResults: 'یہ ملا ہے', finderNone: 'معذرت، ابھی کچھ نہیں ملا۔ یہ دستیاب ہیں:', finderNoGroup: 'اس وقت آپ کے قریب اس میں کچھ دستیاب نہیں۔', matches: 'میچ',
  riderEnterCode: 'اپنا رائیڈر کوڈ درج کریں', riderCodeBody: 'آپ کے ریستوران نے EON-7KQ2-91XD جیسا کوڈ دیا ہے۔', joinAsRider: 'شامل ہوں', codeInvalid: 'یہ کوڈ غلط، استعمال شدہ یا ختم ہو چکا ہے۔', tooManyAttempts: 'بہت زیادہ کوششیں۔ بعد میں کوشش کریں۔',
  activeOrders: 'جاری', completed: 'مکمل', earnings: 'کمائی', cashHandover: 'جمع کرانے والی رقم', noActive: 'کوئی جاری ڈیلیوری نہیں۔ نئی یہاں آئیں گی۔', amountToCollect: 'وصول کریں', navigate: 'راستہ', callCustomer: 'گاہک کو کال',
  pickedUp: 'اٹھا لیا', onTheWay: 'راستے میں', markDelivered: 'پہنچا دیا', confirmCash: 'کیش وصولی کی تصدیق', cashCollected: 'میں نے {amount} نقد وصول کیے', today: 'آج', week: 'اس ہفتے', month: 'اس مہینے', deliveries: 'ڈیلیوریز',
  locationWhy: 'ای او این آپ کا مقام صرف اس وقت گاہک کو دکھاتا ہے جب آپ اس کا آرڈر لے جا رہے ہوں، اور ڈیلیوری کے فوراً بعد بند کر دیتا ہے۔', allowLocation: 'مقام کی اجازت دیں', signedOut: 'آپ کے ریستوران نے آپ کو سائن آؤٹ کر دیا۔',
  newAssignment: 'نئی ڈیلیوری ملی',
}

export const dictionaries: Record<Locale, Record<I18nKey, string>> = { en, ur }
export function translate(locale: Locale, key: I18nKey, vars?: Record<string, string | number>): string {
  let s: string = dictionaries[locale][key] ?? en[key]
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, String(v))
  return s
}
