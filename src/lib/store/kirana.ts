/**
 * A ready-made list of common Indian grocery items, so a kirana shop can fill its shelf in a
 * minute instead of typing each product. Prices are typical MRPs — every one is editable on
 * the shelf afterwards. Written for this app; the names are what buyers search for.
 */
export interface KiranaItem {
  /** Product name in English, with the pack size */
  en: string;
  /** The same in Hindi */
  hi: string;
  /** Typical price in rupees for the pack */
  price: number;
  group: string;
}

export interface KiranaGroup {
  id: string;
  en: string;
  hi: string;
}

export const KIRANA_GROUPS: KiranaGroup[] = [
  { id: "grains", en: "Atta, rice & dal", hi: "आटा, चावल और दाल" },
  { id: "essentials", en: "Oil, ghee & sugar", hi: "तेल, घी और चीनी" },
  { id: "drinks", en: "Tea & coffee", hi: "चाय और कॉफ़ी" },
  { id: "masala", en: "Masala & pickle", hi: "मसाले और अचार" },
  { id: "snacks", en: "Snacks & biscuits", hi: "नमकीन और बिस्किट" },
  { id: "home", en: "Home & personal care", hi: "घर और सफ़ाई" },
];

export const KIRANA: KiranaItem[] = [
  // Atta, rice & dal
  { en: "Whole wheat atta 1 kg", hi: "गेहूँ का आटा 1 किलो", price: 65, group: "grains" },
  { en: "Basmati rice 1 kg", hi: "बासमती चावल 1 किलो", price: 135, group: "grains" },
  { en: "Rice 1 kg", hi: "चावल 1 किलो", price: 75, group: "grains" },
  { en: "Toor dal 1 kg", hi: "तूर दाल 1 किलो", price: 165, group: "grains" },
  { en: "Moong dal 1 kg", hi: "मूंग दाल 1 किलो", price: 145, group: "grains" },
  { en: "Chana dal 1 kg", hi: "चना दाल 1 किलो", price: 95, group: "grains" },
  { en: "Masoor dal 1 kg", hi: "मसूर दाल 1 किलो", price: 90, group: "grains" },
  { en: "Urad dal 1 kg", hi: "उड़द दाल 1 किलो", price: 155, group: "grains" },
  { en: "Sabudana 500 g", hi: "साबूदाना 500 ग्राम", price: 55, group: "grains" },
  { en: "Poha 500 g", hi: "पोहा 500 ग्राम", price: 45, group: "grains" },
  { en: "Maida 1 kg", hi: "मैदा 1 किलो", price: 48, group: "grains" },
  { en: "Sooji 1 kg", hi: "सूजी 1 किलो", price: 52, group: "grains" },
  { en: "Chirwa 500 g", hi: "चिड़वा 500 ग्राम", price: 60, group: "grains" },
  // Oil, ghee & sugar
  { en: "Sunflower oil 1 L", hi: "सूरजमुखी तेल 1 लीटर", price: 165, group: "essentials" },
  { en: "Mustard oil 1 L", hi: "सरसों का तेल 1 लीटर", price: 175, group: "essentials" },
  { en: "Refined oil 1 L", hi: "रिफाइंड तेल 1 लीटर", price: 150, group: "essentials" },
  { en: "Groundnut oil 1 L", hi: "मूंगफली तेल 1 लीटर", price: 190, group: "essentials" },
  { en: "Ghee 500 ml", hi: "घी 500 मिली", price: 285, group: "essentials" },
  { en: "Ghee 1 L", hi: "घी 1 लीटर", price: 550, group: "essentials" },
  { en: "Sugar 1 kg", hi: "चीनी 1 किलो", price: 48, group: "essentials" },
  { en: "Salt 1 kg", hi: "नमक 1 किलो", price: 28, group: "essentials" },
  { en: "Jaggery 500 g", hi: "गुड़ 500 ग्राम", price: 55, group: "essentials" },
  { en: "Honey 500 g", hi: "शहद 500 ग्राम", price: 250, group: "essentials" },
  { en: "Black salt 500 g", hi: "काला नमक 500 ग्राम", price: 45, group: "essentials" },
  // Tea & coffee
  { en: "Tea 250 g", hi: "चाय पत्ती 250 ग्राम", price: 140, group: "drinks" },
  { en: "Tea 500 g", hi: "चाय पत्ती 500 ग्राम", price: 270, group: "drinks" },
  { en: "Coffee 200 g", hi: "कॉफ़ी 200 ग्राम", price: 160, group: "drinks" },
  { en: "Masala chai 250 g", hi: "मसाला चाय 250 ग्राम", price: 155, group: "drinks" },
  { en: "Lemon drink 750 g", hi: "नींबू शरबत 750 ग्राम", price: 95, group: "drinks" },
  { en: "Glucon-D 400 g", hi: "ग्लूकोन-D 400 ग्राम", price: 130, group: "drinks" },
  { en: "Rose syrup 750 ml", hi: "रोज़ सिरप 750 मिली", price: 195, group: "drinks" },
  // Masala & pickle
  { en: "Turmeric 200 g", hi: "हल्दी 200 ग्राम", price: 55, group: "masala" },
  { en: "Cumin 100 g", hi: "जीरा 100 ग्राम", price: 90, group: "masala" },
  { en: "Coriander powder 200 g", hi: "धनिया पाउडर 200 ग्राम", price: 60, group: "masala" },
  { en: "Red chilli powder 200 g", hi: "लाल मिर्च पाउडर 200 ग्राम", price: 75, group: "masala" },
  { en: "Garam masala 100 g", hi: "गरम मसाला 100 ग्राम", price: 95, group: "masala" },
  { en: "Chicken masala 100 g", hi: "चिकन मसाला 100 ग्राम", price: 90, group: "masala" },
  { en: "Sambar masala 100 g", hi: "सांबर मसाला 100 ग्राम", price: 85, group: "masala" },
  { en: "Black pepper 50 g", hi: "काली मिर्च 50 ग्राम", price: 110, group: "masala" },
  { en: "Kasoori methi 50 g", hi: "कसूरी मेथी 50 ग्राम", price: 55, group: "masala" },
  { en: "Asafoetida 50 g", hi: "हींग 50 ग्राम", price: 120, group: "masala" },
  { en: "Mango pickle 400 g", hi: "आम का अचार 400 ग्राम", price: 130, group: "masala" },
  { en: "Mixed pickle 400 g", hi: "मिक्स अचार 400 ग्राम", price: 120, group: "masala" },
  // Snacks & biscuits
  { en: "Glucose biscuits 800 g", hi: "ग्लूकोज़ बिस्किट 800 ग्राम", price: 85, group: "snacks" },
  { en: "Marie biscuits 600 g", hi: "मैरी बिस्किट 600 ग्राम", price: 75, group: "snacks" },
  { en: "Rusk 400 g", hi: "रस्क 400 ग्राम", price: 65, group: "snacks" },
  { en: "Bhujia 400 g", hi: "भुजिया 400 ग्राम", price: 90, group: "snacks" },
  { en: "Potato chips 52 g", hi: "आलू चिप्स 52 ग्राम", price: 20, group: "snacks" },
  { en: "Instant noodles 4 pcs", hi: "इंस्टेंट नूडल्स 4 नग", price: 100, group: "snacks" },
  { en: "Peanuts 500 g", hi: "मूंगफली 500 ग्राम", price: 95, group: "snacks" },
  { en: "Soan papdi 500 g", hi: "सोन पापड़ी 500 ग्राम", price: 165, group: "snacks" },
  { en: "Salt biscuits 400 g", hi: "नमकीन बिस्किट 400 ग्राम", price: 55, group: "snacks" },
  // Home & personal care
  { en: "Dishwash gel 500 ml", hi: "बर्तन वॉश जेल 500 मिली", price: 99, group: "home" },
  { en: "Washing powder 1 kg", hi: "वॉशिंग पाउडर 1 किलो", price: 135, group: "home" },
  { en: "Bathing soap 125 g", hi: "बाथिंग साबुन 125 ग्राम", price: 50, group: "home" },
  { en: "Dishwash bar 200 g", hi: "बर्तन साबुन 200 ग्राम", price: 30, group: "home" },
  { en: "Shampoo sachets 6 pcs", hi: "शैंपू सैशे 6 नग", price: 45, group: "home" },
  { en: "Toothpaste 100 g", hi: "टूथपेस्ट 100 ग्राम", price: 95, group: "home" },
  { en: "Toothbrush", hi: "टूथब्रश", price: 45, group: "home" },
  { en: "Coconut oil 200 ml", hi: "नारियल तेल 200 मिली", price: 145, group: "home" },
  { en: "Talcum powder 100 g", hi: "टैल्कम पाउडर 100 ग्राम", price: 99, group: "home" },
  { en: "Matchbox 10 pcs", hi: "माचिस 10 नग", price: 15, group: "home" },
  { en: "Candles 4 pcs", hi: "मोमबत्ती 4 नग", price: 40, group: "home" },
  { en: "Garbage bags 30 pcs", hi: "कचरा बैग 30 नग", price: 99, group: "home" },
  { en: "Phenyl 500 ml", hi: "फिनाइल 500 मिली", price: 65, group: "home" },
  { en: "Broom", hi: "झाड़ू", price: 90, group: "home" },
  { en: "Scrub pads 3 pcs", hi: "स्क्रब पैड 3 नग", price: 40, group: "home" },
];
