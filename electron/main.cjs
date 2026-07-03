const { app, BrowserWindow, ipcMain, shell } = require('electron')
const path = require('path')
const fs = require('fs')
const https = require('https')

const isDev = process.env.NODE_ENV === 'development'

// Settings file path
const settingsPath = path.join(app.getPath('userData'), 'settings.json')
const savedPromptsPath = path.join(app.getPath('userData'), 'saved-prompts.json')

function loadSavedPrompts() {
  try {
    if (fs.existsSync(savedPromptsPath)) {
      return JSON.parse(fs.readFileSync(savedPromptsPath, 'utf8'))
    }
  } catch {}
  return []
}

function writeSavedPrompts(prompts) {
  fs.writeFileSync(savedPromptsPath, JSON.stringify(prompts, null, 2))
}

function loadSettings() {
  try {
    if (fs.existsSync(settingsPath)) {
      return JSON.parse(fs.readFileSync(settingsPath, 'utf8'))
    }
  } catch {}
  return {
    zyteKey: '',
    anthropicKey: '',
    marketplace: 'amazon.co.uk',
    productTypes: ['mugs', 'prints', 'baseball caps', 'phone cases', 't-shirts'],
  }
}

function saveSettings(settings) {
  fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2))
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    titleBarStyle: 'default',
    title: 'Amazon Research Tool',
  })

  if (isDev) {
    win.loadURL('http://localhost:5173')
  } else {
    win.loadFile(path.join(__dirname, '../dist/index.html'))
  }
}

app.whenReady().then(createWindow)

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow()
})

// --- IPC Handlers ---

ipcMain.handle('open:url', (_event, url) => shell.openExternal(url))

ipcMain.handle('settings:load', () => loadSettings())

ipcMain.handle('settings:save', (_event, settings) => {
  saveSettings(settings)
  return { ok: true }
})

ipcMain.handle('prompts:load', () => loadSavedPrompts())

ipcMain.handle('prompts:save', (_event, idea) => {
  const prompts = loadSavedPrompts()
  const entry = { ...idea, id: Date.now(), savedAt: new Date().toISOString() }
  prompts.unshift(entry)
  writeSavedPrompts(prompts)
  return entry
})

ipcMain.handle('prompts:delete', (_event, id) => {
  const prompts = loadSavedPrompts().filter(p => p.id !== id)
  writeSavedPrompts(prompts)
  return { ok: true }
})

// Generate personalised variants of a saved idea
ipcMain.handle('prompts:personalise', async (_event, { idea, anthropicKey }) => {
  const prompt = `You are a print-on-demand product designer.

Here is an existing mug design prompt:
"${idea.designPrompt}"

The concept is: ${idea.concept}

I want to create a personalised version of this mug with a name on it.

First, decide which name to use:
- If the concept is traditionally associated with women (e.g. flower arranging, baking, yoga, knitting), use "Emma"
- If the concept is traditionally associated with men (e.g. beer, football, fishing, BBQ), use "James"
- If it could go either way or you are unsure, use "Jo" (works for both)

Then adapt the design so the chosen name is naturally integrated:
- If there is text on the mug, weave the name into it (e.g. "Emma's Yoga Mug", "Made for James")
- If there is a character or graphic, add the name to their clothing, a banner, etc.
- If neither applies, add a simple personal touch like a name tag or dedication line

Rules:
- Keep the same font styles, colours, layout, and graphic elements as the original
- The name integration must feel natural, not forced
- Maintain the two-font hierarchy (decorative headline + bold sans-serif body) from the original
- Return ONLY a JSON object, no markdown, no extra text

Use this exact structure:
{"name":"the chosen name","designPrompt":"the full updated prompt with the name integrated","personalisationNote":"one sentence explaining how the name was integrated"}`

  try {
    const body = JSON.stringify({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 800,
      messages: [{ role: 'user', content: prompt }],
    })
    const data = await claudePost(body, anthropicKey)
    const text = data.content[0].text
    const cleaned = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim()
    const json = JSON.parse(cleaned.match(/\{[\s\S]*\}/)[0])
    return [json]
  } catch (e) {
    throw new Error(`Personalise failed: ${e.message}`)
  }
})

// AI-expand search suggestions for a category
ipcMain.handle('suggestions:expand', async (_event, { category, productType, anthropicKey }) => {
  const prompt = `You are a print-on-demand product research assistant helping someone find profitable Amazon search terms for ${productType}.

Generate 12 specific Amazon search keywords for the category: "${category}"

Rules:
- Each keyword should be 2-5 words
- Think like a buyer searching Amazon
- Mix: recipient-based (mug for mum), occasion-based (christmas mug), hobby/interest-based (fishing mug), profession-based (nurse mug)
- Specific beats generic — "funny cat mum mug" is better than "cat mug"
- No duplicates

Respond ONLY with a JSON array of strings. Example: ["keyword one","keyword two"]`

  try {
    const body = JSON.stringify({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 512,
      messages: [{ role: 'user', content: prompt }],
    })
    const data = await claudePost(body, anthropicKey)
    const text = data.content[0].text
    const cleaned = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim()
    return JSON.parse(cleaned.match(/\[[\s\S]*\]/)[0])
  } catch (e) {
    throw new Error(`Failed to generate suggestions: ${e.message}`)
  }
})

// Send ideas directly into the Mockup Tool's designs.json
ipcMain.handle('mockup:send', (_event, ideas) => {
  const mockupPath = path.join(app.getPath('home'), '.mockup-tool', 'designs.json')
  let existing = []
  try {
    if (fs.existsSync(mockupPath)) {
      existing = JSON.parse(fs.readFileSync(mockupPath, 'utf8'))
    }
  } catch {}

  const now = new Date().toLocaleString('en-GB', {
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false,
  }).replace(',', '')

  // Dedup within this batch only — skip ideas whose text is already in the list
  // (allows re-sending after the user clears the Mockup Tool list)
  const existingTexts = new Set(existing.map(e => (e.text || '').trim()).filter(Boolean))

  const newItems = ideas
    .map(idea => ({
      id: require('crypto').randomUUID(),
      source_id: String(idea.id),
      text: idea.designPrompt || idea.concept || '',
      category: [idea.productType, idea.keyword].filter(Boolean).join(' — '),
      added_at: now,
      transparent: true,
    }))
    .filter(item => item.text && !existingTexts.has(item.text.trim()))

  const merged = [...existing, ...newItems]
  fs.mkdirSync(path.dirname(mockupPath), { recursive: true })
  fs.writeFileSync(mockupPath, JSON.stringify(merged, null, 2))
  return { sent: newItems.length }
})

// Fetch Amazon search page via Zyte and parse HTML ourselves
ipcMain.handle('apify:search', async (_event, { keyword, marketplace, zyteKey }) => {
  const domain = marketplace === 'amazon.co.uk' ? 'amazon.co.uk' : 'amazon.com'
  const searchUrl = `https://www.${domain}/s?k=${encodeURIComponent(keyword)}`

  const html = await zyteGetHtml(searchUrl, zyteKey)
  const products = parseAmazonSearch(html, domain)
  console.log('Parsed product count:', products.length)
  if (products.length > 0) console.log('Sample:', JSON.stringify(products[0], null, 2))
  return products
})

// Run Claude analysis on the results
ipcMain.handle('claude:analyse', async (_event, { products, keyword, productTypes, anthropicKey }) => {
  const topProducts = products
    .sort((a, b) => (b.reviewsCount || 0) - (a.reviewsCount || 0))
    .slice(0, 20)

  const summary = topProducts.map(p => ({
    title: p.title,
    reviews: p.reviewsCount,
    rating: p.stars,
    price: p.price,
    brand: p.brand,
  }))

  const prompt = `You are a print-on-demand product research assistant.

I searched Amazon for: "${keyword}"
My marketplace: UK (amazon.co.uk)
Products I can produce: ${productTypes.join(', ')}

Here are the top 20 products by review count:
${JSON.stringify(summary, null, 2)}

Respond with ONLY a valid JSON object — no markdown, no code fences, no text outside the JSON.

The analysis field MUST be written as 4 separate paragraphs joined by \\n\\n covering: (1) dominant themes and design patterns, (2) price points and what justifies higher prices, (3) what the top 5 sellers have in common, (4) gaps or opportunities you can see. Each paragraph should be 2-4 sentences. Do not merge them into one block.

Use this exact structure:
{"analysis":"Paragraph 1 about themes.\\n\\nParagraph 2 about pricing.\\n\\nParagraph 3 about top sellers.\\n\\nParagraph 4 about opportunities.","ideas":[{"productType":"mug","concept":"the winning design concept this is inspired by, and what makes it sell","priceRange":"£9-£11","rationale":"one sentence why this will sell based on the data","designPrompt":"A gpt-image-1 prompt for a flat print-ready mug wrap design on a pure white background. Typography rules: (1) use TWO contrasting font styles — a decorative script or display font for the headline and a bold sans-serif for supporting text, (2) use colour in the text — the headline in a thematic colour (e.g. deep red, navy, forest green) and body text in black or dark grey, (3) vary text sizes to create hierarchy — large headline, smaller body, (4) include exact quoted text with clear layout description (top, centre, bottom). Graphic rules: (5) one simple hand-drawn illustration style graphic that fits the theme, placed naturally between or beside the text, (6) pure white background, (7) no 3D renders, no mug shape — flat artwork only. The result should look like a professionally designed novelty mug, not a basic text print.","styleGuide":"Primary font: [specific decorative/script font style]. Secondary font: bold sans-serif. Headline colour: [hex]. Body colour: #1a1a1a or #000000. Accent graphic: [specific simple hand-drawn element]. 3-4 lines max."}]}

Rules:
- "analysis" must be a SINGLE string — no extra top-level keys
- Suggest 8-10 ideas
- Only use product types from my list: ${productTypes.join(', ')}
- Default to mug unless another product type is clearly better
- designPrompt must be pasteable directly into gpt-image-1
- Be specific, not generic
- Every designPrompt MUST specify two font styles and at least one text colour — never plain black text in a single font`

  const models = [
    'claude-sonnet-4-6',
  ]

  for (let i = 0; i < models.length; i++) {
    const model = models[i]
    console.log(`Claude attempt ${i + 1} using ${model}`)
    try {
      const body = JSON.stringify({ model, max_tokens: 6000, messages: [{ role: 'user', content: prompt }] })
      const data = await claudePost(body, anthropicKey)
      const text = data.content[0].text
      const cleaned = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim()
      const json = JSON.parse(cleaned.match(/\{[\s\S]*\}/)[0])
      if (!Array.isArray(json.ideas) || json.ideas.length === 0) throw new Error('Empty ideas array')
      const strayText = Object.entries(json)
        .filter(([k, v]) => k !== 'analysis' && k !== 'ideas' && typeof v === 'string')
        .map(([, v]) => v).join('\n\n')
      if (strayText) json.analysis = [json.analysis, strayText].filter(Boolean).join('\n\n')
      console.log(`Success on attempt ${i + 1}`)
      return json
    } catch (e) {
      console.log(`Attempt ${i + 1} failed: ${e.message}`)
      if (i === models.length - 1) return { analysis: 'Analysis failed after all retries.', ideas: [] }
    }
  }
})

// --- Helpers ---

// Zyte API — fetch rendered HTML via browserHtml
function zyteGetHtml(url, apiKey) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify({ url, browserHtml: true })
    const auth = Buffer.from(`${apiKey}:`).toString('base64')
    const options = {
      hostname: 'api.zyte.com',
      path: '/v1/extract',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Basic ${auth}`,
        'Content-Length': Buffer.byteLength(payload),
      },
    }
    const req = https.request(options, res => {
      let data = ''
      res.on('data', chunk => { data += chunk })
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data)
          if (res.statusCode >= 400) {
            reject(new Error(`Zyte error ${res.statusCode}: ${parsed.message || data.slice(0, 200)}`))
          } else if (!parsed.browserHtml) {
            reject(new Error('Zyte returned no HTML'))
          } else {
            resolve(parsed.browserHtml)
          }
        } catch {
          reject(new Error(`Invalid response from Zyte (status ${res.statusCode})`))
        }
      })
    })
    req.on('error', reject)
    req.write(payload)
    req.end()
  })
}

// Parse Amazon search results HTML using cheerio
function parseAmazonSearch(html, domain) {
  const cheerio = require('cheerio')
  const $ = cheerio.load(html)
  const products = []

  $('[data-component-type="s-search-result"]').each((_, el) => {
    const item = $(el)
    const asin = item.attr('data-asin')
    if (!asin) return

    // Title
    const title = item.find('h2 a span').first().text().trim()
      || item.find('[data-cy="title-recipe"] span').first().text().trim()

    // Image
    const imageUrl = item.find('.s-image').attr('src') || ''

    // Price — whole + fraction
    const priceWhole = item.find('.a-price-whole').first().text().replace(/[^0-9]/g, '')
    const priceFraction = item.find('.a-price-fraction').first().text().replace(/[^0-9]/g, '')
    const price = priceWhole
      ? { value: parseFloat(`${priceWhole}.${priceFraction || '00'}`), currency: '£' }
      : null

    // Rating — "4.5 out of 5 stars"
    const ratingText = item.find('.a-icon-star-small, .a-icon-star').first().find('.a-icon-alt').text()
      || item.find('[aria-label*="out of 5 stars"]').first().attr('aria-label') || ''
    const starsMatch = ratingText.match(/^([\d.]+)/)
    const stars = starsMatch ? parseFloat(starsMatch[1]) : null

    // Review count — find spans with aria-label like "1,234 ratings"
    let reviewsCount = 0
    item.find('span[aria-label]').each((_, e) => {
      const label = $(e).attr('aria-label') || ''
      const match = label.match(/^([\d,]+)\s+ratings?/i)
      if (match) {
        reviewsCount = parseInt(match[1].replace(/,/g, ''), 10)
        return false // break
      }
    })
    // Fallback: .s-underline-text that's inside a customer reviews link
    if (!reviewsCount) {
      const txt = item.find('a[href*="customerReviews"] .s-underline-text').first().text().replace(/[^0-9]/g, '')
      if (txt) reviewsCount = parseInt(txt, 10)
    }

    // Brand — look for explicit "by BrandName" or "Brand: X" patterns, avoid material/spec text
    let brand = ''
    item.find('.a-size-base.a-color-secondary').each((_, e) => {
      const t = $(e).text().trim()
      // Skip short material/spec values like "Ceramic", "Glass", "Stainless Steel"
      if (t && t.split(' ').length >= 2 && !/^(ceramic|glass|stainless|plastic|metal|wood|cotton|polyester|silicone)/i.test(t)) {
        brand = t
        return false
      }
    })
    // Fallback: try data-cy brand element
    if (!brand) brand = item.find('[data-cy="product-details"] .a-color-secondary').first().text().trim() || ''

    // URL — build from ASIN directly (most reliable)
    const url = asin ? `https://www.${domain}/dp/${asin}` : ''

    if (title) {
      products.push({ asin, title, imageUrl, price, stars, reviewsCount, brand, url })
    }
  })

  return products
}

function claudePost(body, apiKey) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'api.anthropic.com',
      path: '/v1/messages',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'Content-Length': Buffer.byteLength(body),
      },
    }
    const req = https.request(options, res => {
      let data = ''
      res.on('data', chunk => { data += chunk })
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data)
          if (parsed.error) reject(new Error(parsed.error.message))
          else resolve(parsed)
        } catch { reject(new Error('Invalid response from Claude')) }
      })
    })
    req.on('error', reject)
    req.write(body)
    req.end()
  })
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}
