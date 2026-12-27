import 'dotenv/config'
import express from 'express'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const app = express()
const port = Number(process.env.PORT || process.env.API_PORT || 8787)
const youtubeResources = new Set(['videos', 'search', 'commentThreads', 'comments', 'channels'])
const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..')

function normalizedGNewsKey() {
  const key = process.env.GNEWS_API_KEY?.trim() || ''
  const withoutPublicPrefix = key.replace(/^pub_/i, '')
  return /^[a-f\d]{32}$/i.test(withoutPublicPrefix) ? withoutPublicPrefix : ''
}

app.disable('x-powered-by')
app.use(express.json({ limit: '32kb' }))

app.get('/api/status', (_request, response) => {
  response.json({
    youtube: Boolean(process.env.YOUTUBE_API_KEY),
    news: Boolean(normalizedGNewsKey()),
    products: Boolean(process.env.SERPAPI_API_KEY?.trim()),
    movies: Boolean(process.env.TMDB_API_KEY?.trim()),
    ai: Boolean(process.env.OPENAI_API_KEY?.trim()),
    trackedBrand: process.env.TRACKED_BRAND_QUERY || '',
    updatedAt: new Date().toISOString(),
  })
})

app.get('/api/products/search', async (request, response) => {
  const query = typeof request.query.q === 'string' ? request.query.q.trim() : ''
  if (!query) {
    response.status(400).json({ error: 'Enter a product name to search.' })
    return
  }
  const apiKey = process.env.SERPAPI_API_KEY?.trim()
  if (!apiKey) {
    response.status(503).json({ error: 'Product search is not connected. Add SERPAPI_API_KEY to the server .env file.' })
    return
  }

  try {
    const url = new URL('https://serpapi.com/search.json')
    url.searchParams.set('engine', 'google_shopping')
    url.searchParams.set('q', query.slice(0, 160))
    url.searchParams.set('api_key', apiKey)
    url.searchParams.set('google_domain', 'google.co.in')
    url.searchParams.set('gl', 'in')
    url.searchParams.set('hl', 'en')
    url.searchParams.set('currency', 'INR')
    const upstream = await fetch(url, { signal: AbortSignal.timeout(25_000) })
    const data = await upstream.json()
    if (!upstream.ok || data.error) {
      const message = upstream.status === 401 || upstream.status === 403
        ? 'SerpApi rejected this key. Copy the API key from your SerpApi dashboard into SERPAPI_API_KEY and check that your account/plan is active.'
        : upstream.status === 429
          ? 'Product search is rate-limited. Check your SerpApi plan and quota.'
          : 'Product search could not be completed. Check the SerpApi account and query.'
      response.status(upstream.ok ? 502 : upstream.status).json({ error: message })
      return
    }
    const products = (data.shopping_results ?? []).map((item) => ({
      id: String(item.product_id || item.position || item.title),
      title: item.title || 'Untitled product',
      source: item.source || 'Shopping result',
      price: item.price || '',
      extractedPrice: Number.isFinite(Number(item.extracted_price)) ? Number(item.extracted_price) : null,
      rating: Number.isFinite(Number(item.rating)) ? Number(item.rating) : null,
      reviews: Number.isFinite(Number(item.reviews)) ? Number(item.reviews) : null,
      thumbnail: item.thumbnail || '',
      link: item.link || '',
      delivery: item.delivery || '',
    }))
    response.json({ query, products })
  } catch (error) {
    console.error('Product search failed:', error instanceof Error ? error.message : 'unknown error')
    response.status(502).json({ error: 'Could not reach the product search provider right now.' })
  }
})

app.get('/api/movies/search', async (request, response) => {
  const query = typeof request.query.query === 'string' ? request.query.query.trim() : ''
  if (!query) {
    response.status(400).json({ error: 'Enter a movie title to search.' })
    return
  }
  const apiKey = process.env.TMDB_API_KEY?.trim()
  if (!apiKey) {
    response.status(503).json({ error: 'Movie search is not connected. Add TMDB_API_KEY to the server .env file.' })
    return
  }

  try {
    const url = new URL('https://api.themoviedb.org/3/search/movie')
    url.searchParams.set('api_key', apiKey)
    url.searchParams.set('query', query.slice(0, 160))
    url.searchParams.set('include_adult', 'false')
    url.searchParams.set('language', 'en-US')
    url.searchParams.set('page', '1')
    const upstream = await fetch(url, { signal: AbortSignal.timeout(25_000) })
    const data = await upstream.json()
    if (!upstream.ok) {
      const message = upstream.status === 401 || upstream.status === 403
        ? 'TMDB rejected the movie search key. Check TMDB_API_KEY and the API application settings.'
        : 'Movie search could not be completed. Check the TMDB account and query.'
      response.status(upstream.status).json({ error: message })
      return
    }
    const movies = (data.results ?? []).map((movie) => ({
      id: movie.id,
      title: movie.title || movie.original_title || 'Untitled movie',
      overview: movie.overview || '',
      releaseDate: movie.release_date || '',
      rating: Number.isFinite(Number(movie.vote_average)) ? Number(movie.vote_average) : null,
      voteCount: Number.isFinite(Number(movie.vote_count)) ? Number(movie.vote_count) : 0,
      language: movie.original_language || '',
      poster: movie.poster_path ? `https://image.tmdb.org/t/p/w500${movie.poster_path}` : '',
      backdrop: movie.backdrop_path ? `https://image.tmdb.org/t/p/w780${movie.backdrop_path}` : '',
    }))
    response.json({ query, page: data.page || 1, totalResults: data.total_results || 0, movies })
  } catch (error) {
    console.error('Movie search failed:', error instanceof Error ? error.message : 'unknown error')
    response.status(502).json({ error: 'Could not reach the movie database right now.' })
  }
})

app.get('/api/youtube/:resource', async (request, response) => {
  const { resource } = request.params
  if (!youtubeResources.has(resource)) {
    response.status(404).json({ error: 'Unsupported YouTube API resource.' })
    return
  }
  if (!process.env.YOUTUBE_API_KEY) {
    response.status(503).json({ error: 'YouTube is not connected. Add YOUTUBE_API_KEY to the server .env file and restart the app.' })
    return
  }

  try {
    const url = new URL(`https://www.googleapis.com/youtube/v3/${resource}`)
    for (const [key, value] of Object.entries(request.query)) {
      if (key !== 'key' && typeof value === 'string') url.searchParams.set(key, value)
    }
    url.searchParams.set('key', process.env.YOUTUBE_API_KEY)
    const upstream = await fetch(url, { signal: AbortSignal.timeout(25_000) })
    const data = await upstream.json()
    if (!upstream.ok) {
      const message = (resource === 'commentThreads' || resource === 'comments') && upstream.status === 403
        ? 'Comments are unavailable for this video (disabled or restricted).'
        : upstream.status === 403
          ? 'YouTube access was denied or the API quota is exhausted. Check the API key, enabled API, and quota.'
          : 'YouTube could not complete this request. Check the video and API settings.'
      response.status(upstream.status).json({ error: { message } })
      return
    }
    response.json(data)
  } catch (error) {
    console.error('YouTube request failed:', error instanceof Error ? error.message : 'unknown error')
    response.status(502).json({ error: 'Could not reach YouTube right now.' })
  }
})

app.post('/api/ai/chat', async (request, response) => {
  const question = typeof request.body?.question === 'string' ? request.body.question.trim() : ''
  const context = typeof request.body?.context === 'string' ? request.body.context.trim().slice(0, 12000) : ''
  if (!question) {
    response.status(400).json({ error: 'Enter a question for the analytics assistant.' })
    return
  }

  const apiKey = process.env.OPENAI_API_KEY?.trim()
  if (apiKey) {
    try {
      const model = process.env.OPENAI_MODEL?.trim() || 'gpt-4o-mini'
      const upstream = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model,
          temperature: 0.2,
          messages: [
            { role: 'system', content: 'You are the Sentra social analytics assistant. Answer with concise, decision-oriented analysis. Use only the supplied live project data. Clearly distinguish evidence, assumptions, and suggested next actions. Never invent metrics or provider data.' },
            { role: 'user', content: `Analytics context:\n${context || 'No live search has been loaded.'}\n\nQuestion:\n${question}` },
          ],
        }),
        signal: AbortSignal.timeout(30_000),
      })
      const data = await upstream.json()
      if (!upstream.ok) {
        response.status(upstream.status).json({ error: data.error?.message || 'The AI provider could not answer this request.' })
        return
      }
      const answer = data.choices?.[0]?.message?.content?.trim()
      if (!answer) {
        response.status(502).json({ error: 'The AI provider returned an empty answer.' })
        return
      }
      response.json({ answer, mode: 'ai' })
      return
    } catch (error) {
      console.error('AI chat request failed:', error instanceof Error ? error.message : 'unknown error')
    }
  }

  const lowerQuestion = question.toLowerCase()
  const hasContext = Boolean(context)
  let answer = ''
  if (/sentiment|positive|negative|comment/.test(lowerQuestion)) {
    answer = hasContext
      ? 'The comment sentiment section is a bounded lexicon-based sample, not a complete audience survey. Compare positive and negative percentages before drawing conclusions, and verify unexpected results against the displayed comment examples. A useful next step is to look for repeated themes across the top positive and negative comments.'
      : 'Load a live brand or topic in Overview first. Once comments are sampled, I can compare positive, neutral, and negative percentages and identify recurring themes.'
  } else if (/trend|growth|change|performance/.test(lowerQuestion)) {
    answer = hasContext
      ? 'Use returned view, like, comment, and article counts as a snapshot of current availability. Compare these totals with a later refresh before labeling a trend, because the live page does not provide a historical time series.'
      : 'Load a live search before asking for trend analysis. Current results can be a baseline, while a later refresh can reveal whether the snapshot is changing.'
  } else if (/recommend|action|improve|strategy|next/.test(lowerQuestion)) {
    answer = hasContext
      ? 'Prioritize the strongest live channel signals, review recurring themes in the returned content, and build a short action plan: engage with the strongest topic, address the most repeated concern, and monitor the same query after the next refresh.'
      : 'Start with a precise brand or topic search. I recommend identifying the strongest audience signal, then comparing it with sentiment and current news coverage.'
  } else if (/news|article|coverage/.test(lowerQuestion)) {
    answer = hasContext
      ? 'Use news coverage to identify current stories and publishers associated with the topic. Compare headline themes, publishers, and publication time. This dashboard cannot prove virality or historical reach without share metrics.'
      : 'Run a live news or Overview search to collect current article coverage. I can then summarize publisher themes, timing, and coverage gaps.'
  } else {
    answer = hasContext
      ? 'The strongest reliable insights come from exact returned counts, article themes, video metadata, and sampled comment sentiment. Specify whether you want a summary, opportunity analysis, risk analysis, competitor comparison, or a recommended next action.'
      : 'Ask a focused question such as “Summarize the current sentiment,” “What risks should I watch?”, or “Recommend a response strategy.” Load a live query for evidence-based analysis.'
  }
  response.json({ answer, mode: 'local' })
})

app.get('/api/news/search', async (request, response) => {
  const query = typeof request.query.q === 'string' ? request.query.q.trim() : ''
  if (!query) {
    response.status(400).json({ error: 'A news search query is required.' })
    return
  }

  const key = process.env.GNEWS_API_KEY?.trim()?.replace(/^pub_/i, '') || ''
  if (!/^[a-f\d]{32}$/i.test(key)) {
    response.status(503).json({ error: 'News API key format is invalid. Add a valid GNews key to GNEWS_API_KEY on the server.' })
    return
  }

  try {
    const url = new URL('https://gnews.io/api/v4/search')
    url.searchParams.set('q', query.slice(0, 160))
    url.searchParams.set('lang', 'en')
    url.searchParams.set('max', '10')
    url.searchParams.set('sortby', 'publishedAt')
    url.searchParams.set('apikey', key)

    const upstream = await fetch(url, { signal: AbortSignal.timeout(25_000) })
    const contentType = upstream.headers.get('content-type') || ''
    if (!contentType.includes('application/json')) {
      response.status(502).json({ error: 'The news provider returned an invalid response. Check the GNews service and API key.' })
      return
    }

    const data = await upstream.json()
    if (!upstream.ok) {
      const message = upstream.status === 401 || upstream.status === 403
        ? 'GNews rejected this API key. Replace GNEWS_API_KEY with a valid key and restart the server.'
        : upstream.status === 429
          ? 'News search is temporarily rate-limited. Try again later or check the GNews plan.'
          : 'News search could not be completed. Check the GNews provider plan and query.'
      response.status(upstream.status).json({ error: message })
      return
    }

    response.json(data)
  } catch (error) {
    console.error('News request failed:', error instanceof Error ? error.message : 'unknown error')
    response.status(502).json({ error: 'Could not reach the news provider right now.' })
  }
})

if (process.env.NODE_ENV === 'production' || process.argv.includes('--production')) {
  app.use(express.static(resolve(rootDir, 'dist')))
  app.get(/.*/, (_request, response) => response.sendFile(resolve(rootDir, 'dist/index.html')))
}

app.listen(port, () => {
  console.log(`Pulseboard API listening on http://localhost:${port}`)
})