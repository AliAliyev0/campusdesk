/**
 * The language of the pages. English is the text in the code, and this file holds the Turkish for it.
 * The choice is kept in the browser.
 */
function stored() {
    try {
        return localStorage.getItem('language');
    } catch {
        return null;
    }
}

export const language = stored() === 'tr' ? 'tr' : 'en';
export const locale = language === 'tr' ? 'tr-TR' : 'en-GB';

const TURKISH = {
    // Header and sign-in
    'Pages': 'Sayfalar',
    'Book a room': 'Oda ayır',
    'My bookings': 'Rezervasyonlarım',
    'Manage rooms': 'Oda yönetimi',
    'Usage': 'Kullanım',
    'Sign out': 'Çıkış yap',
    'Sign in': 'Giriş yap',
    'Password': 'Şifre',
    'Use the student number and the password that your university gave you.': 'Üniversitenizin verdiği öğrenci numarası ve şifreyle giriş yapın.',
    'First sign-in? Use the temporary password. Forgot your password? The facilities office gives you a new one.': 'İlk girişiniz mi? Geçici şifrenizi kullanın. Şifrenizi unuttuysanız tesis ofisi yenisini verir.',
    'Too many wrong passwords. Please wait 5 minutes and try again.': 'Çok fazla yanlış şifre girildi. Lütfen 5 dakika bekleyip yeniden deneyin.',
    'The student number or password is wrong.': 'Öğrenci numarası veya şifre yanlış.',
    'Choose your password': 'Şifrenizi belirleyin',
    'Change your password': 'Şifrenizi değiştirin',
    'You signed in with a temporary password. Choose a password of your own to continue.': 'Geçici şifreyle giriş yaptınız. Devam etmek için kendi şifrenizi belirleyin.',
    'You need the new password from your next sign-in on.': 'Bundan sonraki girişlerinizde yeni şifrenizi kullanacaksınız.',
    'Temporary password': 'Geçici şifre',
    'Current password': 'Şu anki şifre',
    'New password': 'Yeni şifre',
    'At least 8 characters. Do not use your student number.': 'En az 8 karakter. Öğrenci numaranızı kullanmayın.',
    'Save password': 'Şifreyi kaydet',
    'Back to my account': 'Hesabıma dön',
    'Choose your own password first.': 'Önce kendi şifrenizi belirleyin.',
    'The password of this account cannot be changed.': 'Bu hesabın şifresi değiştirilemez.',
    'The current password is wrong.': 'Şu anki şifre yanlış.',
    'Choose a password that differs from the current one.': 'Şu anki şifrenizden farklı bir şifre belirleyin.',
    'Do not use your student number or e-mail address as the password.': 'Öğrenci numaranızı veya e-posta adresinizi şifre olarak kullanmayın.',
    'My account': 'Hesabım',
    'Students': 'Öğrenciler',
    'Loading your account…': 'Hesabınız yükleniyor…',
    'University details': 'Üniversite bilgileri',
    'These come from the university. Ask the facilities office if something is wrong.': 'Bu bilgiler üniversiteden gelir. Yanlışlık varsa tesis ofisine bildirin.',
    'Name': 'Ad soyad',
    'Optional. Only the facilities office sees it, for example to tell you about a closed room.': 'İsteğe bağlı. Yalnızca tesis ofisi görür; örneğin oda kapandığında size haber vermek için.',
    'Save': 'Kaydet',
    'Change password': 'Şifre değiştir',
    'Your phone number is saved.': 'Telefon numaranız kaydedildi.',
    'Your phone number is removed.': 'Telefon numaranız silindi.',
    'This is a demo account. It has no details to show.': 'Bu bir demo hesabı. Gösterilecek bilgisi yok.',
    'The university gives every student a number, an e-mail address and a temporary password. At the first sign-in, students choose a password of their own.': 'Üniversite her öğrenciye numara, e-posta adresi ve geçici şifre verir. Öğrenci ilk girişte kendi şifresini belirler.',
    'Add a student': 'Öğrenci ekle',
    'First and last name': 'Ad soyad',
    'Create account': 'Hesap aç',
    'Create accounts': 'Hesapları aç',
    'Add many students from a list': 'Listeden toplu öğrenci ekle',
    'One student per line: number, name, e-mail': 'Her satıra bir öğrenci: numara, ad soyad, e-posta',
    'Copy three columns from a spreadsheet, or separate them with a comma or semicolon. At most 100 students at once.': 'Excel’den üç sütunu kopyalayın ya da virgül veya noktalı virgülle ayırın. Bir seferde en fazla 100 öğrenci.',
    'Temporary passwords': 'Geçici şifreler',
    'Give these to the students now. They cannot be shown again.': 'Bunları şimdi öğrencilere verin. Bir daha gösterilemez.',
    'Copy the list': 'Listeyi kopyala',
    'Copied': 'Kopyalandı',
    'Copying failed': 'Kopyalanamadı',
    'Done': 'Tamam',
    'E-mail': 'E-posta',
    'Accounts': 'Hesaplar',
    'Number, name or e-mail': 'Numara, ad veya e-posta',
    'Loading the students…': 'Öğrenciler yükleniyor…',
    'Contact': 'İletişim',
    'Deactivated': 'Kapalı',
    'Active': 'Etkin',
    'New password for {0}': '{0} için yeni şifre',
    'Deactivate': 'Hesabı kapat',
    'Deactivate {0}': '{0} hesabını kapat',
    'Activate': 'Yeniden aç',
    'Activate {0}': '{0} hesabını yeniden aç',
    '{0} can sign in again.': '{0} yeniden giriş yapabilir.',
    '{0} can no longer sign in.': '{0} artık giriş yapamaz.',
    'No student matches the search.': 'Aramaya uyan öğrenci yok.',
    'There are no student accounts yet.': 'Henüz öğrenci hesabı yok.',
    'The first {0} of {1} students. Search to find the others.': '{1} öğrenciden ilk {0} tanesi. Diğerleri için arama yapın.',
    'Give {0} a new temporary password?': '{0} için yeni geçici şifre verilsin mi?',
    'The current password stops working. The student chooses a new one at the next sign-in.': 'Şu anki şifre geçersiz olur. Öğrenci sonraki girişte yeni şifresini belirler.',
    'Deactivate {0}?': '{0} hesabı kapatılsın mı?',
    'The student is signed out and cannot sign in any more. Existing bookings are kept; you can cancel them under Reservations.': 'Öğrencinin oturumu kapanır ve bir daha giriş yapamaz. Mevcut rezervasyonları kalır; bunları Rezervasyonlar sayfasından iptal edebilirsiniz.',
    'The account of {0} is ready.': '{0} numaralı öğrencinin hesabı hazır.',
    '{0} accounts are ready.': '{0} hesap hazır.',
    'Add at most 100 students at once.': 'Bir seferde en fazla 100 öğrenci ekleyin.',
    'The list is empty.': 'Liste boş.',
    'Write the number, the name and the e-mail address.': 'Numarayı, adı soyadı ve e-posta adresini yazın.',
    'Enter the first and last name.': 'Ad ve soyadı yazın.',
    'Enter an e-mail address of the university.': 'Üniversiteye ait bir e-posta adresi yazın.',
    'Student number': 'Öğrenci numarası',
    'University e-mail': 'Üniversite e-postası',
    'Enter a valid student number.': 'Geçerli bir öğrenci numarası yazın.',
    'There is already an account with this student number.': 'Bu öğrenci numarasıyla açılmış bir hesap var.',
    'There is already an account with this e-mail address.': 'Bu e-posta adresiyle açılmış bir hesap var.',
    'Phone number': 'Telefon numarası',
    'The password needs at least 8 characters.': 'Şifre en az 8 karakter olmalı.',
    'The password is too long.': 'Şifre çok uzun.',
    'Enter a valid phone number, with the country code if it is not Turkish.': 'Geçerli bir telefon numarası yazın. Türkiye numarası değilse ülke kodunu ekleyin.',
    'This page was open for too long. Please try again.': 'Bu sayfa çok uzun süre açık kaldı. Lütfen yeniden deneyin.',
    'The server cannot be reached. Check your connection and try again.': 'Sunucuya ulaşılamıyor. Bağlantınızı kontrol edip yeniden deneyin.',
    'Show the password': 'Şifreyi göster',
    'Hide the password': 'Şifreyi gizle',
    'This page was open for too long. Please sign in again.': 'Bu sayfa çok uzun süre açık kaldı. Lütfen yeniden giriş yapın.',
    'This page is not available.': 'Bu sayfa açılamıyor.',
    'The address may be wrong, or your account may not be allowed to open it.': 'Adres yanlış olabilir veya hesabınızın bu sayfayı açma yetkisi olmayabilir.',
    'Something went wrong on our side.': 'Bizden kaynaklanan bir sorun oluştu.',
    'Please try again in a minute.': 'Lütfen bir dakika sonra yeniden deneyin.',
    'Go to the rooms': 'Odalara git',
    'Sign in with another account': 'Başka bir hesapla giriş yap',
    'Page not available': 'Sayfa açılamıyor',
    'Something went wrong': 'Bir sorun oluştu',

    // Rooms
    'Study Room A': 'Çalışma Odası A',
    'Study Room B': 'Çalışma Odası B',
    'Computer Lab': 'Bilgisayar Lab',
    '12 computers and a board': '12 bilgisayar ve tahta',
    'Table for 6 and a whiteboard': '6 kişilik masa ve beyaz tahta',
    '4 single desks': '4 tek kişilik masa',

    // Plan
    'Notifications': 'Bildirimler',
    'Day': 'Gün',
    'Today': 'Bugün',
    'Earlier days': 'Önceki günler',
    'Later days': 'Sonraki günler',
    'Another day': 'Başka bir gün',
    'Seat': 'Yer',
    'Choose a seat': 'Yer seçin',
    'Choose your seat': 'Yerinizi seçin',
    'Board': 'Tahta',
    'Crossed-out seats are taken at this time.': 'Üstü çizili yerler bu saatte dolu.',
    'Choose a day and how long you need the room. Then click a time. In rooms with seats, you choose your seat on a plan.': 'Günü ve ne kadar kalacağınızı seçin. Sonra bir saate tıklayın. Yerleri ayrı olan odalarda yerinizi plandan seçersiniz.',
    'seat {0}': 'yer {0}',
    'Seat {0}': 'Yer {0}',
    'Seat {0}, taken': 'Yer {0}, dolu',
    '{0} seats free': '{0} boş yer',
    '{0} free': '{0} boş',
    'Full': 'Dolu',
    'You choose your seat': 'Yerinizi siz seçersiniz',
    'Booked as a whole': 'Tamamı ayrılır',
    'No seat is free at this time': 'Bu saatte boş yer yok',
    'Check in between {0} and {1}, or the seat is given away.': '{0} ile {1} arasında geldiğinizi onaylayın, yoksa yer başkasına açılır.',
    'Your seat is booked': 'Yeriniz ayrıldı',
    'A seat is free: {0}': 'Boş yer var: {0}',
    'In a room with seats, every seat counts on its own.': 'Yerleri ayrı olan odalarda her yer ayrı sayılır.',
    'This seat is already booked {0}': 'Bu yer bu saatte zaten dolu: {0}',
    'This room does not have this seat.': 'Bu odada böyle bir yer yok.',
    'You have already booked a seat in this room at this time.': 'Bu saatte bu odada zaten bir yer ayırdınız.',
    'Admin panel': 'Yönetim paneli',
    'Admin sign-in': 'Yönetici girişi',
    'Only for the facilities office.': 'Yalnızca tesis ofisi içindir.',
    'Rooms, reservations, student accounts and usage.': 'Odalar, rezervasyonlar, öğrenci hesapları ve kullanım.',
    'Username': 'Kullanıcı adı',
    'The username or password is wrong.': 'Kullanıcı adı veya şifre yanlış.',
    'Overview': 'Genel bakış',
    'Today’s reservations': 'Bugünkü rezervasyonlar',
    'All reservations': 'Bütün rezervasyonlar',
    'No reservations today.': 'Bugün rezervasyon yok.',
    'Rooms now': 'Odaların şu anki durumu',
    'Manage': 'Yönet',
    'In the room': 'Odada',
    'Not here yet': 'Henüz gelmedi',
    'Coming': 'Bekleniyor',
    'Reservations today': 'Bugünkü rezervasyon',
    'Running now': 'Şu an süren',
    '{0} checked in': '{0} kişi geldi',
    'Still to come': 'Sırada',
    'Cancelled today': 'Bugün iptal',
    'Open rooms': 'Açık oda',
    '{0} of {1} seats taken': '{1} yerden {0} dolu',
    'Taken': 'Dolu',
    'Dark theme': 'Koyu tema',
    'Light theme': 'Açık tema',
    'Free': 'Boş',
    'Closed': 'Kapalı',
    'Over': 'Geçti',
    'Loading the rooms…': 'Odalar yükleniyor…',
    'There are no rooms yet.': 'Henüz oda yok.',
    'The rooms could not be loaded.': 'Odalar yüklenemedi.',
    'Closed: {0}': 'Kapalı: {0}',
    'Closed for bookings': 'Rezervasyona kapalı',
    'Start': 'Başlangıç',
    'How long': 'Süre',
    '30 min': '30 dk',
    '1 h': '1 sa',
    '1.5 h': '1,5 sa',
    '2 h': '2 sa',
    'Repeat': 'Tekrar',
    'Only this day': 'Yalnızca bu gün',
    'Every week, 2 weeks': 'Her hafta, 2 hafta',
    'Every week, 3 weeks': 'Her hafta, 3 hafta',
    'Every week, 4 weeks': 'Her hafta, 4 hafta',
    'You are on the waiting list': 'Bekleme listesindesiniz',
    'Tell me when it is free': 'Boşalınca haber ver',
    'Book these {0} days': 'Bu {0} günü ayır',
    'Book this day': 'Bu günü ayır',
    'No day is free': 'Boş gün yok',
    'Check the {0} weeks': '{0} haftayı kontrol et',
    'Book {0}': 'Ayır: {0}',
    'Only students can book rooms.': 'Yalnızca öğrenciler oda ayırabilir.',
    'The first to book gets it.': 'Oda ilk ayıranın olur.',
    'Check in between {0} and {1}, or the room is given away.': '{0} ile {1} arasında geldiğinizi onaylayın, yoksa oda başkasına açılır.',
    'See my bookings': 'Rezervasyonlarımı gör',
    'See my waiting list': 'Bekleme listemi gör',
    'Your room is booked': 'Odanız ayrıldı',
    'You can cancel each day on its own.': 'Her günü ayrı ayrı iptal edebilirsiniz.',
    'You are told here when it becomes free. The first to book gets it.': 'Boşaldığında burada haber alırsınız. Oda ilk ayıranın olur.',
    'Nothing was booked. Check the weeks again.': 'Hiçbir gün ayrılmadı. Haftaları yeniden kontrol edin.',
    'Morning': 'Sabah',
    'Afternoon': 'Öğleden sonra',
    'Evening': 'Akşam',
    '{0}, {1}, free': '{0}, {1}, boş',
    '{0}, {1}, taken': '{0}, {1}, dolu',
    '{0}, {1}, your booking': '{0}, {1}, sizin rezervasyonunuz',
    '{0}, {1}, not enough time for this length': '{0}, {1}, bu süre sığmıyor',
    'No more times today': 'Bugün için saat kalmadı',
    'Crossed-out times are taken. Click one to be told when it becomes free. Dark blue times are yours. Pale times are too short for the chosen length.': 'Üstü çizili saatler dolu. Birine tıklarsanız boşalınca haber alırsınız. Koyu mavi saatler sizin. Soluk saatlere seçtiğiniz süre sığmıyor.',
    'Book this room?': 'Bu odayı ayırmak istiyor musunuz?',
    'This time is taken': 'Bu saat dolu',
    'This time cannot be booked': 'Bu saat ayrılamaz',
    'Book': 'Ayır',
    'Close': 'Kapat',

    // Notifications
    '{0} is free': '{0} boşaldı',
    'Your booking starts at {0}': 'Rezervasyonunuz saat {0} itibarıyla başlıyor',
    'Check in between {0} and {1}.': '{0} ile {1} arasında geldiğinizi onaylayın.',
    'If you cannot come, cancel it before {0}.': 'Gelemeyecekseniz saat {0} olmadan iptal edin.',
    '{0} is closed for new bookings': '{0} yeni rezervasyonlara kapatıldı',
    'Reason: {0}.': 'Neden: {0}.',
    'Your booking is still valid: {0}.': 'Rezervasyonunuz hâlâ geçerli: {0}.',
    'The admin cancelled your booking': 'Yönetici rezervasyonunuzu iptal etti',
    'Show': 'Göster',
    'Show {0}': 'Göster: {0}',
    'Got it': 'Anladım',
    'Got it: {0}': 'Anladım: {0}',
    'This could not be saved.': 'Bu kaydedilemedi.',

    // My bookings
    'Coming up': 'Yaklaşanlar',
    'You have no upcoming bookings.': 'Yaklaşan rezervasyonunuz yok.',
    'Waiting list': 'Bekleme listesi',
    'You are told here when one of these times becomes free. The first to book gets it.': 'Bu saatlerden biri boşaldığında burada haber alırsınız. Oda ilk ayıranın olur.',
    'Past and cancelled': 'Geçmiş ve iptal edilenler',
    'Loading bookings…': 'Rezervasyonlar yükleniyor…',
    'You have no past or cancelled bookings yet.': 'Henüz geçmiş veya iptal edilmiş rezervasyonunuz yok.',
    'Your bookings could not be loaded.': 'Rezervasyonlarınız yüklenemedi.',
    'You checked in at {0}': 'Gelişinizi onayladınız: {0}',
    'The time to check in is over': 'Geliş onayı süresi doldu',
    'Check in now, until {0}': 'Geldiğinizi şimdi onaylayın, son saat {0}',
    'Check in from {0}. It is too late to cancel.': 'Geliş onayı {0} itibarıyla açılır. İptal için artık geç.',
    'Check in between {0} and {1}': 'Geliş onayı: {0} ile {1} arasında',
    'I’m here': 'Buradayım',
    'I’m here: check in to {0}': 'Buradayım: {0}',
    'You are checked in. {0} is yours until {1}.': 'Gelişiniz onaylandı. {0}, {1} saatine kadar sizin.',
    'Cancel booking': 'İptal et',
    'Cancel booking of {0}': 'Rezervasyonu iptal et: {0}',
    'Cancel this booking?': 'Bu rezervasyon iptal edilsin mi?',
    '{0}. Others can book this time then.': '{0}. Bu saati sonra başkaları ayırabilir.',
    'Yes, cancel it': 'Evet, iptal et',
    'Keep booking': 'Vazgeç',
    '{0} is cancelled.': '{0} iptal edildi.',
    'Free now': 'Şimdi boş',
    'Still taken': 'Hâlâ dolu',
    'Book it': 'Ayır',
    'Leave list': 'Listeden çık',
    'Leave the waiting list for {0}': 'Bekleme listesinden çık: {0}',
    'You no longer wait for {0}.': 'Artık şunu beklemiyorsunuz: {0}.',
    'Confirmed': 'Onaylı',
    'Cancelled': 'İptal edildi',
    'Completed': 'Tamamlandı',
    'No check-in until {0}': '{0} saatine kadar gelen olmadı',
    'Cancelled by the admin': 'Yönetici iptal etti',
    'Checked in at {0}': 'Geliş onayı: {0}',

    // Manage rooms
    'Rooms': 'Odalar',
    'Closing a room stops new bookings at once. Existing reservations are kept.': 'Oda kapatılınca yeni rezervasyon hemen durur. Mevcut rezervasyonlar korunur.',
    'Open for booking': 'Rezervasyona açık',
    'Closed until {0}': 'Kapalı, son gün {0}',
    'Close room': 'Odayı kapat',
    'Reopen room': 'Odayı yeniden aç',
    'Close {0}': 'Kapat: {0}',
    'Reopen {0}': 'Yeniden aç: {0}',
    'All rooms': 'Bütün odalar',
    '{0} upcoming reservation': '{0} yaklaşan rezervasyon',
    '{0} upcoming reservations': '{0} yaklaşan rezervasyon',
    '{0} student': '{0} öğrenci',
    '{0} students': '{0} öğrenci',
    '{0} of {1}': '{0}, {1}',
    'Close {0}?': '{0} kapatılsın mı?',
    'This affects {0}. The reservations are kept, and the students are told that it is closed.': 'Etkilenen: {0}. Rezervasyonlar korunur ve öğrencilere odanın kapandığı bildirilir.',
    'Close and inform': 'Kapat ve bildir',
    'Keep open': 'Açık kalsın',
    '{0} is open for booking again.': '{0} yeniden rezervasyona açık.',
    '{0} is closed. Existing reservations are kept.': '{0} kapatıldı. Mevcut rezervasyonlar korunur.',
    'Reservations': 'Rezervasyonlar',
    'Filter reservations': 'Rezervasyonları süz',
    'Room': 'Oda',
    'Date': 'Tarih',
    'Status': 'Durum',
    'Any status': 'Bütün durumlar',
    'Period': 'Dönem',
    'Today and later': 'Bugün ve sonrası',
    'Before today': 'Bugünden önce',
    'All days': 'Bütün günler',
    'Example booking': 'Örnek kayıt',
    'Yours': 'Sizin',
    'Go to the admin panel': 'Yönetim paneline git',
    'Loading reservations…': 'Rezervasyonlar yükleniyor…',
    'No reservations match these filters.': 'Bu seçimlere uyan rezervasyon yok.',
    'Time': 'Saat',
    'Student': 'Öğrenci',
    'Action': 'İşlem',
    'Cancel': 'İptal et',
    'Cancel reservation of {0}': 'Rezervasyonu iptal et: {0}',
    'Reason for cancelling the reservation of {0}': 'İptal nedeni: {0}',
    'Choose a reason': 'Bir neden seçin',
    'What is the reason?': 'Nedeni nedir?',
    'Note for the student': 'Öğrenciye not',
    'Cancel reservation': 'Rezervasyonu iptal et',
    'Keep': 'Vazgeç',
    'Keep reservation of {0}': 'Rezervasyon kalsın: {0}',
    'The reservation of {0} is cancelled.': '{0} adlı öğrencinin rezervasyonu iptal edildi.',
    'No check-in': 'Gelen olmadı',
    'Room maintenance or defect': 'Oda bakımda veya arızalı',
    'Room needed for an exam or event': 'Oda sınav veya etkinlik için gerekli',
    'Reservation breaks the rules': 'Rezervasyon kurallara aykırı',
    'Other': 'Diğer',
    'Closed days': 'Kapalı günler',
    'Close one or all rooms for some days, such as holidays or exam weeks.': 'Bir odayı veya bütün odaları tatil ya da sınav haftası gibi günlerde kapatın.',
    'First day': 'İlk gün',
    'Last day': 'Son gün',
    'Reason, shown to students': 'Neden (öğrenciler görür)',
    'Close these days': 'Bu günleri kapat',
    'Remove': 'Kaldır',
    'Remove closure of {0}': 'Kapatmayı kaldır: {0}',
    '{0} closed, {1}. Existing reservations are kept.': '{0} kapatıldı, {1}. Mevcut rezervasyonlar korunur.',
    '{0} can be booked again, {1}.': '{0} yeniden ayrılabilir, {1}.',

    // Usage
    'Room usage': 'Oda kullanımı',
    'Period': 'Dönem',
    'This week': 'Bu hafta',
    'This month': 'Bu ay',
    'From': 'İlk gün',
    'To': 'Son gün',
    '{0} to {1}': '{0} – {1}',
    'Usage per room': 'Oda başına kullanım',
    'Loading the figures…': 'Rakamlar yükleniyor…',
    'Choose the first and the last day.': 'İlk ve son günü seçin.',
    'There are no reservations in this period.': 'Bu dönemde rezervasyon yok.',
    'Share of the opening hours': 'Açık saatlere oranı',
    'Booked': 'Ayrılan süre',
    'Checked in': 'Geliş onaylı',
    '{0} h': '{0} sa',
    '{0} min': '{0} dk',
    '{0} h {1} min': '{0} sa {1} dk',
    '{0} %': '%{0}',
    'of {0}': 'toplam {0}',
    '{0} of {1} booked': '{1} içinde {0} ayrılmış',
    '{0} without check-in': '{0} kişi gelmedi',
    'part of cancelled': 'iptallerin içinde',
    'Busiest hours': 'En yoğun saatler',
    'Booked share of all rooms in each hour, in percent.': 'Her saatte bütün odaların yüzde kaçının ayrıldığı.',
    'Colours': 'Renkler',
    'Up to 25': '25’e kadar',
    'Up to 50': '50’ye kadar',
    'Up to 75': '75’e kadar',
    'Up to 100': '100’e kadar',
    'is the time of confirmed and completed reservations in this period. Cancelled reservations do not count.': 'bu dönemdeki onaylı ve tamamlanmış rezervasyonların toplam süresidir. İptal edilenler sayılmaz.',
    'Share': 'Oran,',
    'is the booked time divided by the opening hours, 08:00 to 22:00 on every day of the period. Days on which a room was closed are not deducted.': 'ayrılan sürenin açık saatlere bölümüdür. Açık saatler dönemin her günü 08:00–22:00 arasıdır. Odanın kapalı olduğu günler düşülmez.',
    'includes reservations without a check-in.': 'sayısına kimsenin gelmediği rezervasyonlar da dahildir.',
    'counts the reservations whose student confirmed the arrival.': 'sayısı, öğrencinin geldiğini onayladığı rezervasyonlardır.',
    'adds up the same weekday of all weeks in the period. A reservation from 10:30 to 12:00 fills half of the first hour and all of the second.': 'dönemdeki haftaların aynı günlerini toplar. 10:30–12:00 arası bir rezervasyon ilk saatin yarısını, ikinci saatin tamamını doldurur.',

    // Messages of the server, without the full stop
    'The server cannot be reached. Check your connection and try again': 'Sunucuya ulaşılamıyor. Bağlantınızı kontrol edip yeniden deneyin',
    'Sign in again to continue': 'Devam etmek için yeniden giriş yapın',
    'The request failed. Try again': 'İşlem tamamlanamadı. Yeniden deneyin',
    'The last day must not be before the first day': 'Son gün ilk günden önce olamaz',
    'Choose a period of at most {0} days': 'En fazla {0} günlük bir dönem seçin',
    'The last day has already passed': 'Son gün çoktan geçti',
    'Give a reason for closing': 'Kapatma nedenini yazın',
    'The reason can have at most {0} characters': 'Neden en fazla {0} karakter olabilir',
    'Room is already booked {0}': 'Oda bu saatte zaten dolu: {0}',
    'The first and the last day are required': 'İlk ve son gün gerekli',
    'Room not found': 'Oda bulunamadı',
    'Room does not exist': 'Oda bulunamadı',
    'Reservation not found': 'Rezervasyon bulunamadı',
    'The request contains an invalid value': 'İstekte geçersiz bir değer var',
    'Room, date, start and end are required': 'Oda, tarih, başlangıç ve bitiş gerekli',
    'Start and end must use whole minutes': 'Başlangıç ve bitiş tam dakika olmalı',
    'The reservation start time has already passed': 'Rezervasyonun başlangıç saati geçti',
    'This time is free. You can book it now': 'Bu saat boş. Şimdi ayırabilirsiniz',
    'You have already booked a part of this time': 'Bu sürenin bir kısmını zaten ayırdınız',
    'You are already waiting for this time': 'Bu saati zaten bekliyorsunuz',
    'Room is closed': 'Oda kapalı',
    'This room is closed on this day': 'Bu oda bu gün kapalı',
    'This room is closed on this day: {0}': 'Bu oda bu gün kapalı: {0}',
    'Only confirmed reservations can be checked in to': 'Geliş yalnızca onaylı rezervasyonlarda onaylanabilir',
    'You have already checked in': 'Gelişinizi zaten onayladınız',
    'Choose at most {0} weeks': 'En fazla {0} hafta seçin',
    'Choose different weeks of the same weekday, within {0} weeks': '{0} hafta içinde, aynı günün farklı haftalarını seçin',
    'Only confirmed reservations can be cancelled': 'Yalnızca onaylı rezervasyonlar iptal edilebilir',
    'You can only check in to your own reservations': 'Yalnızca kendi rezervasyonunuzda gelişinizi onaylayabilirsiniz',
    'Check-in opens at {0}': 'Geliş onayı saat {0} itibarıyla açılır',
    'Check-in was only possible until {0}': 'Geliş onayı için son saat {0} idi',
    'Daily booking limit reached ({0} per day)': 'Günlük rezervasyon sınırına ulaştınız (günde {0})',
    'Reservations must be within opening hours ({0})': 'Rezervasyon açık saatler içinde olmalı ({0})',
    'Choose a reason for the cancellation': 'İptal nedenini seçin',
    'Describe the reason in the note': 'Nedeni notta açıklayın',
    'The note can have at most {0} characters': 'Not en fazla {0} karakter olabilir',
    'You can only cancel your own reservations': 'Yalnızca kendi rezervasyonunuzu iptal edebilirsiniz',
    'Cancellation is only possible until 1 hour before start': 'İptal yalnızca başlangıçtan 1 saat öncesine kadar mümkün',
    'End time must be after start time': 'Bitiş saati başlangıçtan sonra olmalı',
    'Maximum duration is 2 hours': 'En uzun süre 2 saattir',
    'Rooms can be booked at most {0} days ahead': 'Odalar en fazla {0} gün önceden ayrılabilir',
    'You already have a booking in another room at this time': 'Bu saatte başka bir odada rezervasyonunuz var'
};

/** The text in the chosen language, with {0}, {1}, … replaced by the values. Unknown texts stay as they are. */
export function t(text, ...values) {
    const found = language === 'tr' && Object.hasOwn(TURKISH, text) ? TURKISH[text] : text;
    return found.replace(/\{(\d)\}/g, (_, index) => values[index]);
}

/** A message of the server. It arrives as an English sentence that may contain a time, a number or a reason. */
export function translateMessage(message) {
    if (language !== 'tr') {
        return message;
    }
    const line = message.match(/^Line (\d+): (.*)$/);
    if (line) {
        return 'Satır ' + line[1] + ': ' + translateMessage(line[2]);
    }
    if (Object.hasOwn(TURKISH, message)) {
        return TURKISH[message];
    }
    const text = message.replace(/\.$/, '');
    if (Object.hasOwn(TURKISH, text)) {
        return TURKISH[text] + '.';
    }
    for (const pattern of Object.keys(TURKISH).filter(key => key.includes('{0}') && !key.startsWith('{'))) {
        const [before, after] = pattern.split('{0}');
        if (!after.includes('{') && text.length > before.length + after.length && text.startsWith(before) && text.endsWith(after)) {
            return t(pattern, text.slice(before.length, text.length - after.length)) + '.';
        }
    }
    return message;
}

function translatePage() {
    document.documentElement.lang = language;
    if (language === 'en') {
        return;
    }
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
        const node = walker.currentNode;
        const text = node.data.trim().replace(/\s+/g, ' ');
        if (text) {
            node.data = node.data.replace(/\S[\s\S]*\S|\S/, () => t(text));
        }
    }
    document.querySelectorAll('[aria-label]').forEach(node => node.setAttribute('aria-label', t(node.getAttribute('aria-label'))));
    document.title = document.title.split(' – ').map(part => t(part)).join(' – ');
}

const control = document.querySelector('#language');
translatePage();
if (control) {
    const other = language === 'tr' ? 'en' : 'tr';
    control.textContent = other === 'tr' ? 'Türkçe' : 'English';
    control.lang = other;
    control.hidden = false;
    control.addEventListener('click', () => {
        localStorage.setItem('language', other);
        location.reload();
    });
}

const SUN = 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4';
const MOON = 'M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z';

/** The button that switches between the light and the dark theme stands next to the language. */
function addThemeButton() {
    const root = document.documentElement;
    const themeButton = document.createElement('button');
    themeButton.type = 'button';
    themeButton.className = control.className + ' theme';
    themeButton.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path/></svg>';
    const show = () => {
        const dark = root.dataset.theme === 'dark';
        themeButton.querySelector('path').setAttribute('d', dark ? SUN : MOON);
        themeButton.title = t(dark ? 'Light theme' : 'Dark theme');
        themeButton.setAttribute('aria-label', themeButton.title);
    };
    themeButton.addEventListener('click', () => {
        root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
        localStorage.setItem('theme', root.dataset.theme);
    });
    new MutationObserver(show).observe(root, { attributeFilter: ['data-theme'] });
    show();
    if (control.classList.contains('language')) {
        const switches = document.createElement('div');
        switches.className = 'switches';
        control.replaceWith(switches);
        switches.append(control);
    }
    control.before(themeButton);
}

if (control) {
    addThemeButton();
}
