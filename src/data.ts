import { Dish, Table } from './types';

export const DISH_CATALOG: Dish[] = [
  {
    id: 'dish-1',
    name: 'Signature Truffle Burger',
    description: 'Premium wagyu beef, black truffle aioli, aged gruyère cheese, and wild arugula on a toasted artisan brioche bun.',
    price: 18.00,
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAQ62wCwfyoeAJLPMaio2A8hc5T6Gu6sQ9RjdaKvLvxbBbkua9dLkoZVXoQFrhlROFp0pG89oBmDar29OUk1Vv3KmWhvfzi7jkPYSriDIzK5N9iu2hFll44MWy8Eg2dKcDguPMAQfATXdT9ReRCZQGdVhFe1xqYFnT4rIx-g8iC-GA6sxG_2BGbvhpDR-MzC4W8_C77yylS2FPykol4Ru2-SLUFNveyobOTwWhlUdoL16adPrpYRJhKa8QQm_a9P6YcNtjTAY_4ZSeq',
    rating: 4.9,
    category: 'Mains',
    isVeg: false,
    isBestseller: true
  },
  {
    id: 'dish-2',
    name: 'Wild Mushroom Risotto',
    description: 'Creamy Carnaroli rice slow-cooked with assorted forest mushrooms, 24-month aged parmesan, and a hint of white wine.',
    price: 16.50,
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDhxG9ht0hEJdc_gFaDWm0UlhSpOQGq6J1it2paK4q2gQOE39pcrkBvEG6xb4Ugl7z6_N7O33iV9Sp9LjBMse--s8d8sgczNEZGAGKBdxBnE5DQq6ZeC3iVp6l8Lq3FUgORynC0z62KcDcuiyuB1RnKSUWyPS_lNK63f3WHeahaqsdR169ejs0pEowGNOUuYuVIV24mutoQIyGCh5X1xjK8hjdP-o0cNxk7QWlNE0K55muFxP1OR2BbdE8hpyJ03fJliJA7Ticp1xqk',
    rating: 4.8,
    category: 'Mains',
    isVeg: true
  },
  {
    id: 'dish-3',
    name: 'Heirloom Caprese Salad',
    description: 'Farm-to-table heirloom tomatoes, fresh buffalo mozzarella, hand-picked basil, and aged balsamic reduction.',
    price: 12.00,
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBDTG1EhAI58WQEG6-gVtvu2V2iNmrzBNvk45Ci43OHOGZtpV8vg5S_RbipDrW3KtNOM2fB7AQ9gy35k-3EfsJL6s55e4TFJr28hFi2cu8_8lpjCoVT5CMulDRzWCKtyYkYZ6k_Utlkn_7GPVQVUE_2KvE33Pkxnw2jZO_sNq1nCB9DMWiIHG_t4Xn6_NFf3xf4tbL2WqnKrlSrXTtTcGIsxhCPSBEG05muyBG1Bs3uHsJ8WhpEGK6CHTebPXVOX4geWkEVrqgsNmh9',
    rating: 4.7,
    category: 'Appetizers',
    isVeg: true
  },
  {
    id: 'dish-4',
    name: 'Glazed Atlantic Salmon',
    description: 'Pan-seared salmon with a wild honey and citrus glaze, served with garlic roasted asparagus and organic quinoa.',
    price: 24.00,
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAZIpIXwkEQz59dxNsvkCPDk7DqCjH5wEVYrAYDJTnfK_WnnAmNUHsSW7SytGK4AnVM0mOg6vqA917o6HJaRkGb_LaYSijLZTj6i2UgjymC7qffpbhtysyuO3CrZ3ixeCkr7B9u_efwYjZkr3OSjH1i8Mi7D76-lMn2J17iodEY-RIzy34CpDjIf_35Q0KrHC4_Yri3sbkjq4TNHeScKARqvCDQFC4iiBcSfx0_HjPRJs-LB42wKkd62DXKmkOrbmja7GRLC4dZ5KtC',
    rating: 5.0,
    category: 'Mains',
    isVeg: false
  },
  {
    id: 'dish-5',
    name: 'Truffle Fries',
    description: 'Crispy truffle parmesan fries served in a small wire basket. The fries are golden-brown, sprinkled with fresh parsley and grated parmesan cheese.',
    price: 8.00,
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAXCf8vn_RZTb5VfvFiVTGIwDYNtHt-cKG-HIC8Ne3lgwBGgV8rXAF5Ber7o8MDoDwSjVO25ab_F-jP5qWSOZe2ZfM9JSsRWZXbm6h3EVdj5YKtdo41y10TIXbS8T-ec7KPV28s2KGztJ8RYSGFyZmXiyCzxAopD7PdcqgZqUgo1Wg5u3nGCP1mgXslK36bpy2m-gjnYbGvyVT-kkBlz-f5cy1mihnNjD81xy2tScby7FjbeOFshbJ0EXedtqvQG_DqiJdp91b2TabB',
    rating: 4.7,
    category: 'Appetizers',
    isVeg: true
  },
  {
    id: 'dish-6',
    name: 'Classic Bruschetta',
    description: 'Three artisanal bruschettas with diced tomatoes, fresh basil, and extra virgin olive oil on toasted ciabatta bread.',
    price: 9.50,
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCPVNPuWRiyNtS1-NzR1sHTzaTiDhNUd9WhT8yMgaFpzEy4yTh_sEB6ADvop5bQ06XnS81QdfKOzGDGhmdbxoWyc5vJk30m2ZbViP6E5nkGttqDUD9UqYkc4_3NKiuKgIeFt7gXrt9lSj_z62LSr7aAv4vN9j9K3BB6t7vfcGKUw__Hivt2Ee5PWoyYkskmM5xwxwi8sqshaU8H4YNkHBk2L0xayhaFcXKXb7i-Y7NtwZLfHnoFteKE9rdMSBwBUd_YIY7qxNu-O6AG',
    rating: 4.6,
    category: 'Appetizers',
    isVeg: true
  },
  {
    id: 'dish-7',
    name: 'Garlic Focaccia',
    description: 'Warm garlic and rosemary focaccia bread squares in a wooden bowl with golden crusts and a soft aromatic texture.',
    price: 6.00,
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuChGQFqco5OOHoDs2s7BkiZfssfXlN8rD8jJB50-NhLz9L7eKfex_cIcHoM2Yiyco6lIeHZZoF5X6j0OKw-fywq9ImMqQJbQmiwni_yw39NzHT5iFkBLFBXY7b3zD3tJNBBdKCyUYycoNm3aHogaizU6dQ2cLeFzu31nFkFrGPfTUY4nxVOMQ60pmCDxYR3q7h2t3QecWb3hyUJsVTlNyy_Z-Of2uhOHN9Zjq4BBcgSnnc6hhjZXQ8JvyF_FNuLMm3eM60HwTFKWjqk',
    rating: 4.5,
    category: 'Appetizers',
    isVeg: true
  },
  {
    id: 'dish-8',
    name: 'Crispy Calamari',
    description: 'Panko-crusted calamari rings with a side of spicy marinara sauce and a fresh lemon wedge.',
    price: 11.00,
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB6iCEK9wtvtp0KFKJHSONhNtoG_oHHZYk3mI9DqZbkp8yILdSYJPCzIvjZnRZpB_nIL0SgIXG-5LlX8Y3KFKziCxBXsi_TQjegJNOJDDnM4SKWG479Gx4ZCBRh3Xw-erst10Ik1Q0mgRiIBs0_GhqLIfFiX2ULUL7rCgNnRN0rqQGXHHjnCK85XjJjQYvPYKvEL81U0L3HIrTMYkmhKYxmbV_UnIP_3HIqo714GRMGKARTW9Qu1T-TKojQm3SPSIRnqAvSUwFs9tc0',
    rating: 4.8,
    category: 'Appetizers',
    isVeg: false
  },
  {
    id: 'dish-9',
    name: 'Greek Artisan Salad',
    description: 'Vibrant Mediterranean salad with colorful heirloom tomatoes, crisp cucumber, kalamata olives, and creamy feta cheese, drizzled with olive oil.',
    price: 16.50,
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBIv5WmyTmkgqwQzMyMqaep94I2dOpxREzPS4b126u79vOcejWn6FozplbgydmDOv3xPC36MIhjkjgBzM6tR9Pk6g6Q2Y8NnpfMa3KoQ1RjQg5qb6q7-XXAedkLls2c5XuO3oZ2vmj6Pd291kbAynYSTjECNfEHUiikls-Ks0c4BobJhxnPoy9RJfslAxis7nfbu2iaOYfGMHFn_qxmOs2w9JDwoHLSzNActPMXlr3BRYqvu02dF_QYMPde8r4rW-uqgywkuZ9wzWEq',
    rating: 4.8,
    category: 'Appetizers',
    isVeg: true
  },
  {
    id: 'dish-10',
    name: 'Hibiscus Sparkler',
    description: 'Tall condensation-covered glass of sparkling hibiscus iced tea with fresh mint leaves and a lime wedge.',
    price: 6.00,
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBUcWXHS2mAoDA-nLjcQMTzsMKg-1ogEqlw6wYQFO6y4g6taAKW2Qj3TkpK8_MSpmv52KGoYTaszfc9NJy0pkW6uhsZgJPV_ntOtVLsEwhMElktiAK1uZuK6u8vh0saRf0FEVcs2IPL-VAE7VDFBuGG-7Nkh7USO6DP7G8YRUcaBiaLZlqoTE3w8Al2o4ly2uww4e_NVU5EhwDIrv6-qJCUAlz1NsVJpgCfHvrr3NuGH2N5ZjSXjMQLt8UziGgEnVhr6Ep9FqY3aQZW',
    rating: 4.7,
    category: 'Drinks',
    isVeg: true,
    isBestseller: true
  },
  {
    id: 'dish-11',
    name: 'Sea Bass Crudo',
    description: 'Thinly sliced raw fresh sea bass drizzled with premium cold-pressed extra virgin olive oil, sea salt flakes, and citrus juice.',
    price: 21.50,
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuC7OJPzYhfpb5E-WQ26nzSIbgYA93BGL7LjqfLHk8iEPXz58Tyaa4txvzoyGg44n-r9vhmmqufLDQH5a8kHdImQH8bp1_ERuKnUI34ACvJsgC8q8N5znvE_2EBrHlke8I7RxqdQg-zeYnnezpnOxmbYPGZEkqb8mu0yKbsQ3NoOJbCN6Q1uu3o-QQEOzvIIOyNR-GgC9fplncBTktMXpdjGd48n67jsAJ0l7ARRRNQvjFGYCqfTz2dyewWvAw3zHH0pBATFGw9IEoVB',
    rating: 4.8,
    category: 'Mains',
    isVeg: false,
    isBestseller: true
  },
  {
    id: 'dish-12',
    name: 'Signature Carbonara',
    description: 'Glossy egg-based sauce, crispy guanciale bits, fresh ground black pepper, and imported Pecorino Romano cheese over thick spaghetti.',
    price: 18.50,
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAxq1gMNQV1Qz-IXRFqb1CFsHqf3fjGUnkBjMS0ay34BkAvdN3xEmjw05ik6hHA4GYIurSp9pDTmhkJYDZumWOJ66HdndxxqljHDa7mXlR1NQSYuT1zr1hHztjZMfeAr1sO8iMfp6bTXr9-Hr04CVUCQosCwMdxI8QoL-0W76JKHpY0gP9NvcN1-BVoIdfTsyk-yUY1PcghbNGVHV5C0iAAiOlrIbEwnkwQeluz6Da06Ln5jT5nL0cSUsk6QyKBAL4O_DqxuD1Rqfqw',
    rating: 4.9,
    category: 'Mains',
    isVeg: false,
    isBestseller: true
  },
  {
    id: 'dish-13',
    name: 'Molten Lava Cake',
    description: 'Decadent dark chocolate sponge cake with a warm liquid molten chocolate center, served with vanilla bean ice cream.',
    price: 10.00,
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCNZV0eFEOpki1rig0_FRfAokXxgrxPLEL9cO79hkQiyUYObmMepWn1cNMeJlSrh3YJ_vFhxAhPl46Ar5OGbvlMOsCDZKmjFsBZwLolVy3K3hjKmjVn8qCnlz6LOwiVZwx8wHZZmHcaNDxlbBBcYEHD7sLV815zhcYVuqtZJv-U75go_I3mE-ez_tPU8-o_5v1-02TXR4DsdN75Fjdh1OZJZNhvkzahV_fn7gSY5l1vbDbKsfVK-ZUOJUa_Bxn43Rklpzpv11L0KjyF',
    rating: 4.9,
    category: 'Desserts',
    isVeg: true,
    isBestseller: true
  }
];

export const INITIAL_TABLES: Table[] = [
  { id: 'T01', name: 'T01', status: 'occupied', capacity: 4 },
  { id: 'T02', name: 'T02', status: 'occupied', capacity: 2 },
  { id: 'T03', name: 'T03', status: 'available', capacity: 2 },
  { id: 'T04', name: 'T04', status: 'occupied', capacity: 4 },
  { id: 'T05', name: 'T05', status: 'available', capacity: 2 },
  { id: 'T06', name: 'T06', status: 'occupied-alert', capacity: 2 },
  { id: 'T07', name: 'T07', status: 'occupied', capacity: 4 },
  { id: 'T08', name: 'T08', status: 'available', capacity: 2 },
  { id: 'T09', name: 'T09', status: 'blocked', capacity: 2 },
  { id: 'T10', name: 'T10', status: 'occupied', capacity: 6 },
  { id: 'T11', name: 'T11', status: 'occupied', capacity: 4 },
  { id: 'T12', name: 'T12', status: 'available', capacity: 2 }
];
