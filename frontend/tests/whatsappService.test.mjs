import assert from 'node:assert/strict'
import test from 'node:test'
import {
  generateProductEnquiryMessage,
  generateWhatsAppUrl,
  isValidHttpUrl,
  openWhatsAppEnquiry,
} from '../src/services/whatsappService.js'

test('generateProductEnquiryMessage formats exact template with visible price', () => {
  const msg = generateProductEnquiryMessage({
    name: 'Traditional Gold Necklace',
    product_code: 'EJ001',
    gold_purity: '22K',
    weight: 15,
    price: 125000,
    show_price: true,
  })

  assert.equal(
    msg,
    [
      'Hello EVERSHINE JEWELS,',
      '',
      'I am interested in the following jewellery product.',
      '',
      'Product Name: Traditional Gold Necklace',
      '',
      'Product Code: EJ001',
      '',
      'Gold Purity: 22K',
      '',
      'Weight: 15 grams',
      '',
      'Price: ₹1,25,000',
      '',
      'Please share more details about this product.',
    ].join('\n')
  )
})

test('generateProductEnquiryMessage omits price when show_price is false', () => {
  const msg = generateProductEnquiryMessage({
    name: 'Classic Gold Ring',
    product_code: 'EJ003',
    gold_purity: '18K',
    weight: 4.8,
    price: 34500,
    show_price: false,
  })

  assert.equal(msg.includes('Price:'), false)
  assert.equal(msg.includes('34,500'), false)
  assert.equal(msg.includes('Weight: 4.8 grams'), true)
})

test('generateWhatsAppUrl sanitizes number and encodes message', () => {
  const url = generateWhatsAppUrl('+91 98765-43210', 'Hello EVERSHINE JEWELS')
  assert.equal(url, 'https://wa.me/919876543210?text=Hello%20EVERSHINE%20JEWELS')
})

test('openWhatsAppEnquiry blocks unavailable products', () => {
  const res = openWhatsAppEnquiry(
    { name: 'Piece', product_code: 'EJ999', availability: 'unavailable' },
    { whatsapp_number: '919876543210' }
  )
  assert.deepEqual(res, { ok: false, reason: 'unavailable' })
})

test('generateProductEnquiryMessage supports custom WhatsApp template and omits hidden price', () => {
  const tpl = 'Hi {business_name}! Enquiry for {product_name} [{product_code}] {weight}\n{price}'
  const withPrice = generateProductEnquiryMessage(
    { name: 'Haram', product_code: 'EJ010', weight: 25, price: 200000, show_price: true },
    'EVERSHINE GOLD',
    tpl
  )
  assert.equal(
    withPrice,
    'Hi EVERSHINE GOLD! Enquiry for Haram [EJ010] 25 grams\nPrice: ₹2,00,000'
  )

  const hiddenPrice = generateProductEnquiryMessage(
    { name: 'Haram', product_code: 'EJ010', weight: 25, price: 200000, show_price: false },
    'EVERSHINE GOLD',
    tpl
  )
  assert.equal(hiddenPrice.includes('Price:'), false)
  assert.equal(hiddenPrice, 'Hi EVERSHINE GOLD! Enquiry for Haram [EJ010] 25 grams')
})

test('isValidHttpUrl allows only explicit http/https URLs', () => {
  assert.equal(isValidHttpUrl('https://instagram.com/evershine'), true)
  assert.equal(isValidHttpUrl('javascript:alert(1)'), false)
  assert.equal(isValidHttpUrl(''), false)
})
