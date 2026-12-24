// Oyundaki bütün yazılar burada. Anons, bahane ya da espri değiştirmek için sadece bu dosyayı düzenle.
const AD = 'Samet';

const METIN = {
  rutbeler: [[0, 'Çiçeği burnunda'], [400, 'Devriye Yunusu'], [1000, 'Kıdemli Yunus'], [2000, 'Sirenlerin efendisi'], [3500, 'Şehir efsanesi']],

  // Yaya kovalamaca
  yaya: [
    { anons: 'Merkezden {ad}. Gazi Caddesi\'nde bir tepsi orcik alıp kaçan bir şahıs var. Cevizli olduğu değerlendiriliyor. Acil intikal.', ad: 'Orcik hırsızı', bahane: 'Gakgoş valla kaçmıyordum, misafir geldi eve, çay soğuyor.' },
    { anons: '{ad}, Harput yolundaki kahveden okey takımının sahte okeyini çalan şahıs yaya olarak kaçıyor. Dört emekli mağdur, durum çok ciddi.', ad: 'Okey taşı kaçağı', bahane: 'Bitmeme bir taş kalmıştı memur bey. Bir taş!' },
    { anons: 'Merkezden {ad}. Çarşıda seçmece karpuzu seçip parasını vermeyen şahıs koşarak uzaklaşıyor. Karpuz da yanında.', ad: 'Karpuz kaçakçısı', bahane: 'Abi seçmece yazıyordu, ben de seçtim.' },
    { anons: '{ad}, düğünden takı kesesini alıp kaçan biri var. Gelinin halası peşinde ama topuklu ayakkabıyla yetişemiyor.', ad: 'Takı kesesi hırsızı', bahane: 'Ben zaten çeyrek takmıştım, para üstünü alıyordum.' },
    { anons: 'Merkezden {ad}. Berberde tıraşın yarısında hesabı ödemeden kaçan şahıs. Eşkâl kolay, saçının sadece solu kesik.', ad: 'Yarım tıraşlı şahıs', bahane: 'Yanlardan az al dedim, sıfıra vurdu abi. Sen olsan kaçmaz mıydın?' }
  ],

  // Araç kovalamacası
  arac: [
    { anons: 'Merkezden {ad}. Dur ihtarına uymayan kırmızı araç, son ses arabesk çalarak kaçıyor. Müzikten takip edebilirsin.', renk: 0xd02030, ad: 'Arabeskçi kırmızı araç', bahane: 'Sireni şarkının parçası sandım gakgoş, çok güzel girdi.' },
    { anons: '{ad}, sarı araç Gazi Caddesi\'nde drift atıp kaçtı. Köfteci dumandan şikâyetçi, Harput köftesi isli olmuş.', renk: 0xf2b600, ad: 'Driftçi sarı araç', bahane: 'Drift değildi memur bey, direksiyon biraz boşluk yapıyor.' },
    { anons: 'Merkezden {ad}. Mor modifiyeli araç hız sınırını ikiye katladı. Harput\'a iki dakikada çıkmış, radara da el sallamış, fotoğraf net.', renk: 0x7a35c9, ad: 'Mor modifiyeli araç', bahane: 'Annem yemek soğuyor dedi abi, anne lafı bu.' },
    { anons: '{ad}, yeşil araç benzini alıp ödemeden çıktı. Bir de market poşeti istemiş, poşet parası da duruyor.', renk: 0x1f9d55, ad: 'Yeşil kaçak araç', bahane: 'Temassız çektim sandım. Temas olmamış demek ki.' }
  ],

  // Çevirme
  cevirme: [
    { anons: 'Merkezden {ad}. Haritadaki noktada çevirme kuruyoruz. Evraka bak, plakaya bak, bahaneye bakma.', ad: 'Çevirme noktası' },
    { anons: '{ad}, Hazar Gölü tarafında uygulama var. Bugün herkesin acelesi varmış, bir sana yokmuş.', ad: 'Hazar çevirmesi' }
  ],
  temizLaf: ['Buyur abi, evraklar tamam. Çay da var termosta.', 'Kolay gelsin memur bey, hiç acelem yok.', 'Evraklar burada. İlk defa eksiksizim, bir fotoğrafımı çeker misiniz?', 'Yarışta değilim abi, kırkla geliyordum. Arkadakiler sövdü.'],
  lekeLaf: ['Gakgoş komiser benim eniştemin askerlik arkadaşı.', 'Memur bey şimdi arabadan inmesem, eşofman altı pijama da…', 'Vallahi iki dakikalık yere gidiyordum.', 'Bir şey yok abi ya, hayırlı işler, ben kaçtım.', 'Abi bugün doğum günüm. Geçen hafta da doğum günümdü.', 'Hanım arıyor abi, telefona sen bak istersen.'],
  isimler: ['Hüsnü Tekerlek', 'Şaban Vites', 'Nurten Kavşak', 'Cemal Debriyaj', 'Rıza Sinyal', 'Gülten Şerit', 'Bayram Rampa', 'Selami Geçiş', 'Perihan Korna', 'Yaşar Virajlı'],

  // Komik ihbarlar: p = puan, r = sonuç
  ihbar: [
    { ad: 'Horoz ihbarı', anons: 'Merkezden {ad}. Bir vatandaş, komşunun horozu gece üçte ötüyor diyor. Horoz ifade vermeyi reddediyor.', soru: 'Horoz sana dik dik bakıyor. Komşular balkonda, herkes senden bir hamle bekliyor.',
      sec: [['Horoza saati göster, sabahı beklemesini söyle', 60, 'Horoz saate baktı, sustu. Mahalle alkışladı. Kimse nasıl olduğunu anlamadı.'], ['Horozla göz temasını kesme', 100, 'Kırk saniye sürdü. Önce horoz gözünü kaçırdı. Bu mahallede artık adın var.'], ['Sireni aç', 10, 'Mahalledeki bütün horozlar öttü. Dokuz yeni ihbar geldi.']] },
    { ad: 'Düğün konvoyu', anons: '{ad}, düğün konvoyu yolu kapatmış, damat arabanın üstünde çayda çıra oynuyor. Trafik kilit.', soru: 'Kayınpeder mendili sana uzatıyor. Zurnacı da gözünün içine bakıyor.',
      sec: [['Mumları al, iki tur çayda çıra oyna', 100, 'Oynaya oynaya yol açıldı. Düğün videosunun kapağında sen varsın.'], ['Megafonla anons yap', 60, 'Anonsu şarkı sandılar, bir tur daha döndüler. Sonra açıldı.'], ['Damada ceza yaz', 20, 'Makbuzu damada taktılar, elli lira iğneyle.']] },
    { ad: 'Ağaçtaki kedi', anons: 'Merkezden {ad}. Ağaçta mahsur kalan kedi var. İtfaiye yolda ama kedi özellikle motorlu birini bekliyormuş.', soru: 'Kedi tepede, altında on çocuk. Hepsi sana bakıyor.',
      sec: [['Motorun üstüne çık, kediyi al', 80, 'Kediyi aldın. Montun tırmık içinde ama çocuklar adını kediye verdi.'], ['Tost aç, bekle', 100, 'Kaşarın kokusuna kendi indi. Kırk yıllık polis taktiği.'], ['Kediye kimlik sor', 30, 'Kedi kimliğini vermedi. Tutanağa "tekir" yazıldı.']] },
    { ad: 'Mangal dumanı', anons: '{ad}, Hazar Gölü kıyısında yoğun duman ihbarı. Yangın değil, Kemal abi mangal yakıyor. Yine.', soru: 'Kemal abi seni gördü, ekmeğin arasına bir şeyler koyuyor bile.',
      sec: [['Mangalı izinli alana taşımasına yardım et', 100, 'Hem kural yerini buldu hem kanatlar yanmadı. Kemal abi duacın.'], ['Görevdeyim abi, sadece bir tane', 50, 'Bir tane dedin, on bir oldu. Telsizde ağzın dolu konuştun.'], ['Kokudan delil topla', 40, 'Delil dört dakikada bitti. Dosya kapandı.']] },
    { ad: 'Balkondaki top', anons: 'Merkezden {ad}. Çocukların topu Nezahat teyzenin balkonuna kaçmış. Teyze bıçağı eline almış, topu kesecekmiş.', soru: 'Teyze yukarıda, top elinde. Çocuklar arkana saklandı.',
      sec: [['Teyzenin elini öp, bir çay iç', 100, 'Top kurtuldu. Yanında bir tabak da börek geldi.'], ['Çocuklarla beraber özür dile', 80, 'Teyze yumuşadı ama topu bir hafta mutfakta misafir etti.'], ['Topu rehine say, müzakere başlat', 60, 'Teyzenin tek talebi vardı: Biri şu televizyonun kumandasını ayarlasın.']] },
    { ad: 'Park yeri kavgası', anons: '{ad}, iki komşu park yeri için tartışıyor. Biri yere sandalye koymuş, öbürü sandalyeye oturmuş.', soru: 'İkisi de aynı anda "Memur bey siz söyleyin" diyor.',
      sec: [['Sandalyeyi al, motoru oraya park et', 90, 'İkisi de sustu, barıştı ve beraber sana söylenmeye başladı.'], ['Taş kâğıt makas yaptır', 100, 'Final üç buçuk dakika sürdü. Kaybeden, kazanana çay ısmarladı.'], ['İkisini de dinle', 40, 'Konu 1994 yılına kadar gitti. Hâlâ dinliyorsun.']] }
  ],

  // Enseye şaplaktan sonra suçlunun lafı
  saplak: ['Ah gakgoş! Bi daha yaparsam iki tane vur.', 'Babam da tam buraya vururdu, duygulandım.', 'Eyvallah abi, aklım başıma geldi. Sol tarafı da çalışmaya başladı.', 'Harput\'tan duydular bunu ya.', 'Tamam tamam, orcikleri de geri vereyim.'],

  carpma: ['Sigortacı arıyor…', 'Kaporta gitti!', 'Amir bunu görmesin', 'Boya çiziği o, silinir'],
  yayaKacti: ['Yavaş abi!', 'Hoop!', 'Ödüm koptu!', 'Evladım yavaş!'],
  kacti: ['Şahıs ara sokakta izini kaybettirdi. Merkez not aldı: "Bir çay içsin, kendine gelsin."', 'Kaçtı gitti. Telsizde kısa bir sessizlik oldu, sonra biri öksürdü.']
};
