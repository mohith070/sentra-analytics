import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import {
  Activity, ArrowRight, Check, ChevronDown, ChevronRight, CircleHelp, CirclePlay,
  Clapperboard, Eye, EyeOff, ExternalLink, Gauge, Laugh, LayoutDashboard, LockKeyhole,
  LogOut, Mail, MessageCircle, Newspaper, Package, Play, Search, ShoppingBag, Sparkles,
  TrendingUp, UserRound, Video, X, Star, Send, Bot, Copy,
} from 'lucide-react'
import Sentiment from 'sentiment'
import { onAuthStateChanged } from 'firebase/auth'
import type { User } from 'firebase/auth'
import { createEmailAccount, firebaseAuth, firebaseConfigured, signInAsGuest, signInWithEmail, signInWithGoogle, signOutUser } from './firebase'
import './App.css'

type YouTubeVideo = {
  id: string
  title: string
  channelTitle: string
  thumbnail: string
  publishedAt: string
  viewCount?: string
  likeCount?: string
  commentCount?: string
}

type YouTubeApiResponse = {
  items?: Array<{
    id: string
    snippet: {
      title: string
      channelTitle: string
      publishedAt: string
      thumbnails: { medium?: { url: string }; high?: { url: string }; default?: { url: string } }
    }
    statistics?: { viewCount?: string; likeCount?: string; commentCount?: string }
  }>
  error?: { message?: string }
}

type YouTubeVideoDetails = {
  id: string
  snippet: {
    title: string
    description: string
    channelTitle: string
    channelId: string
    publishedAt: string
    categoryId?: string
    tags?: string[]
    thumbnails: { medium?: { url: string }; high?: { url: string }; default?: { url: string } }
  }
  statistics: { viewCount?: string; likeCount?: string; commentCount?: string }
  contentDetails: { duration: string }
}

type YouTubeCommentSnippet = {
  textDisplay: string
  authorDisplayName: string
  authorProfileImageUrl?: string
  publishedAt: string
  likeCount: number
}

type YouTubeComment = {
  id: string
  author: string
  avatar?: string
  text: string
  publishedAt: string
  likeCount: number
  score: number
  sentiment: 'positive' | 'negative' | 'neutral'
}

type CommentThreadResponse = {
  items?: Array<{
    snippet: { topLevelComment: { id: string; snippet: YouTubeCommentSnippet }; totalReplyCount: number }
    replies?: { comments?: Array<{ id: string; snippet: YouTubeCommentSnippet }> }
  }>
  nextPageToken?: string
  error?: { message?: string }
}

type RepliesResponse = {
  items?: Array<{ id: string; snippet: YouTubeCommentSnippet }>
  nextPageToken?: string
  error?: { message?: string }
}

type NewsArticle = {
  title: string
  description?: string
  image?: string
  url: string
  publishedAt: string
  source: { name: string }
}

type ProductResult = {
  id: string
  title: string
  source: string
  price: string
  extractedPrice: number | null
  rating: number | null
  reviews: number | null
  thumbnail: string
  link: string
  delivery: string
}

type MovieResult = {
  id: number
  title: string
  overview: string
  releaseDate: string
  rating: number | null
  voteCount: number
  language: string
  poster: string
  backdrop: string
}

type GNewsResponse = {
  articles?: NewsArticle[]
  errors?: string[]
  error?: string
}

type YouTubeSearchResponse = {
  items?: Array<{
    id: { videoId?: string }
    snippet: {
      title: string
      channelTitle: string
      publishedAt: string
      description: string
      thumbnails: { high?: { url: string }; medium?: { url: string }; default?: { url: string } }
    }
  }>
  error?: { message?: string }
}

type YouTubeSearchVideoResponse = {
  items?: Array<{ id: string; statistics?: { viewCount?: string; likeCount?: string; commentCount?: string } }>
  error?: { message?: string }
}

const sentimentAnalyzer = new Sentiment()

const productSuggestions = [
  { name: 'Wireless headphones', category: 'Audio', image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80' },
  { name: 'Running sneakers', category: 'Footwear', image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=600&q=80' },
  { name: 'Smart watch', category: 'Wearables', image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80' },
  { name: 'Instant camera', category: 'Photography', image: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=600&q=80' },
  { name: 'Skincare serum', category: 'Beauty', image: 'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=600&q=80' },
  { name: 'Gaming keyboard', category: 'Gaming', image: 'https://images.unsplash.com/photo-1595225476474-87563907a212?auto=format&fit=crop&w=600&q=80' },
  { name: 'Smartphone', category: 'Electronics', image: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=600&q=80' },
  { name: 'Wireless earbuds', category: 'Audio', image: 'https://images.unsplash.com/photo-1606220945770-b5b6c2c55bf1?auto=format&fit=crop&w=600&q=80' },
  { name: 'Coffee maker', category: 'Home', image: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=600&q=80' },
  { name: 'Travel backpack', category: 'Accessories', image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=600&q=80' },
]

const newsSuggestions = [
  { name: 'Viral world news', category: 'World', image: 'https://images.unsplash.com/photo-1495020689067-958852a7765e?auto=format&fit=crop&w=600&q=80' },
  { name: 'Breaking news today', category: 'Top stories', image: 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=600&q=80' },
  { name: 'AI technology news', category: 'Technology', image: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=600&q=80' },
  { name: 'Climate change headlines', category: 'Environment', image: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=600&q=80' },
  { name: 'Space discovery news', category: 'Science', image: 'https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?auto=format&fit=crop&w=600&q=80' },
  { name: 'Celebrity trending news', category: 'Entertainment', image: 'https://images.unsplash.com/photo-1516280440614-37939bbacd81?auto=format&fit=crop&w=600&q=80' },
  { name: 'Viral sports moments', category: 'Sports', image: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=600&q=80' },
  { name: 'Business market news', category: 'Business', image: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=600&q=80' },
  { name: 'Health and science news', category: 'Health', image: 'https://images.unsplash.com/photo-1505751172876-fa1923c5c528?auto=format&fit=crop&w=600&q=80' },
  { name: 'Viral entertainment news', category: 'Culture', image: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=600&q=80' },
]

const movieSuggestions = [
  { name: 'Avatar: Fire and Ash', category: 'Sci-fi', image: 'https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?auto=format&fit=crop&w=600&q=80' },
  { name: 'Zootopia 2', category: 'Animation', image: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=600&q=80' },
  { name: 'Dune: Part Two', category: 'Adventure', image: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=600&q=80' },
  { name: 'Inside Out 2', category: 'Animation', image: 'https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=600&q=80' },
  { name: 'Deadpool & Wolverine', category: 'Action', image: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=600&q=80' },
  { name: 'Oppenheimer', category: 'Drama', image: 'https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&w=600&q=80' },
  { name: 'Interstellar', category: 'Sci-fi', image: 'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=600&q=80' },
  { name: 'Spider-Man: Across the Spider-Verse', category: 'Animation', image: 'https://images.unsplash.com/photo-1535016120720-40c646be5580?auto=format&fit=crop&w=600&q=80' },
  { name: 'The Batman', category: 'Action', image: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=600&q=80' },
  { name: 'The Dark Knight', category: 'Action', image: 'https://images.unsplash.com/photo-1509347528160-9a9e33742cdb?auto=format&fit=crop&w=600&q=80' },
]

const memeSuggestions = [
  { name: '#memes', category: 'Popular hashtag', image: 'https://images.unsplash.com/photo-1531259683007-016a7b628fc3?auto=format&fit=crop&w=600&q=80' },
  { name: '#dankmemes', category: 'Popular hashtag', image: 'https://images.unsplash.com/photo-1546776310-eef45dd6d63c?auto=format&fit=crop&w=600&q=80' },
  { name: '#relatablememes', category: 'Popular hashtag', image: 'https://images.unsplash.com/photo-1517849845537-4d257902454a?auto=format&fit=crop&w=600&q=80' },
  { name: '#catmemes', category: 'Popular hashtag', image: 'https://images.unsplash.com/photo-1573865526739-10659fec78a5?auto=format&fit=crop&w=600&q=80' },
  { name: '#gamingmemes', category: 'Popular hashtag', image: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=600&q=80' },
  { name: '#reactionmemes', category: 'Popular hashtag', image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80' },
  { name: 'Funny meme compilation', category: 'Video search', image: 'https://images.unsplash.com/photo-1527224857830-43a7acc85260?auto=format&fit=crop&w=600&q=80' },
  { name: 'Viral meme creators', category: 'Creator search', image: 'https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=600&q=80' },
  { name: 'Meme shorts', category: 'Video search', image: 'https://images.unsplash.com/photo-1516280440614-37939bbacd81?auto=format&fit=crop&w=600&q=80' },
  { name: 'Latest internet memes', category: 'Trend search', image: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=600&q=80' },
]

function parseYouTubeVideoId(url: string) {
  try {
    const parsedUrl = new URL(url.trim())
    const host = parsedUrl.hostname.replace(/^www\./, '')
    if (host === 'youtu.be') return parsedUrl.pathname.split('/').filter(Boolean)[0] ?? null
    if (host !== 'youtube.com' && host !== 'm.youtube.com') return null
    if (parsedUrl.pathname === '/watch') return parsedUrl.searchParams.get('v')
    const match = parsedUrl.pathname.match(/^\/(?:shorts|embed|live)\/([^/?]+)/)
    return match?.[1] ?? null
  } catch {
    return null
  }
}

function formatViewCount(value?: string) {
  const views = Number(value)
  if (!Number.isFinite(views)) return '— views'
  return `${Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(views)} views`
}

function formatDuration(value: string) {
  const [, hours = '0', minutes = '0', seconds = '0'] = value.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/) ?? []
  const totalMinutes = Number(hours) * 60 + Number(minutes)
  return totalMinutes > 0 ? `${totalMinutes}:${seconds.padStart(2, '0')}` : `${Number(seconds)} sec`
}

function formatNumber(value?: string) {
  const count = Number(value)
  return Number.isFinite(count) ? Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(count) : '—'
}

function formatRupeePrice(price: string, extractedPrice: number | null) {
  if (!price && extractedPrice === null) return 'Price not listed'

  const inRupees = /₹|rs\.?|inr/i.test(price)
  if (inRupees) {
    const parsed = extractedPrice ?? Number(price.replace(/[^\d.]/g, ''))
    if (Number.isFinite(parsed)) {
      return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(parsed)
    }
  }

  const parsed = Number(price.replace(/[^\d.]/g, ''))
  const amount = extractedPrice !== null ? extractedPrice : parsed
  if (!Number.isFinite(amount)) return price || 'Price not listed'

  const rupees = inRupees ? amount : amount * 83.5
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(rupees)
}

async function readJsonResponse<T>(response: Response): Promise<T & { error?: string }> {
  const contentType = response.headers.get('content-type') || ''
  const text = await response.text()
  if (!contentType.includes('application/json')) {
    throw new Error(text.trim().startsWith('<')
      ? 'The server returned an HTML page instead of JSON. Restart the API server and verify /api/news/search is available.'
      : 'The server returned a non-JSON response.')
  }
  try {
    return JSON.parse(text) as T & { error?: string }
  } catch {
    throw new Error('The server returned invalid JSON.')
  }
}

async function fetchYouTubeJson<T extends { error?: { message?: string } }>(
  resource: string,
  values: Record<string, string>,
  signal?: AbortSignal,
) {
  const params = new URLSearchParams(values)
  const response = await fetch(`/api/youtube/${resource}?${params}`, { signal })
  const payload = await response.json() as T
  if (!response.ok) {
    const errorMessage = typeof payload.error === 'string' ? payload.error : payload.error?.message
    throw new Error(errorMessage || `YouTube API request failed (${response.status}).`)
  }
  return payload
}

async function fetchVideoDetails(videoId: string, signal?: AbortSignal): Promise<YouTubeVideoDetails> {
  const payload = await fetchYouTubeJson<{ items?: YouTubeVideoDetails[] } & { error?: { message?: string } }>(
    'videos',
    { part: 'snippet,statistics,contentDetails', id: videoId },
    signal,
  )
  if (!payload.items?.[0]) throw new Error('YouTube did not return details for this video. Check that the video is public.')
  return payload.items[0]
}

function scoreYouTubeComment(id: string, snippet: YouTubeCommentSnippet): YouTubeComment {
  const text = snippet.textDisplay.replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&quot;/g, '"')
  const score = sentimentAnalyzer.analyze(text).score
  return {
    id,
    author: snippet.authorDisplayName,
    avatar: snippet.authorProfileImageUrl,
    text,
    publishedAt: snippet.publishedAt,
    likeCount: snippet.likeCount ?? 0,
    score,
    sentiment: score > 0 ? 'positive' : score < 0 ? 'negative' : 'neutral',
  }
}

async function fetchAllVideoComments(
  videoId: string,
  signal: AbortSignal,
  onProgress: (partialComments: YouTubeComment[]) => void,
): Promise<YouTubeComment[]> {
  const comments = new Map<string, YouTubeComment>()
  let pageToken = ''
  do {
    const page = await fetchYouTubeJson<CommentThreadResponse & { error?: { message?: string } }>(
      'commentThreads',
      { part: 'snippet,replies', videoId, maxResults: '100', textFormat: 'plainText', ...(pageToken ? { pageToken } : {}) },
      signal,
    )
    for (const thread of page.items ?? []) {
      const topLevel = thread.snippet.topLevelComment
      comments.set(topLevel.id, scoreYouTubeComment(topLevel.id, topLevel.snippet))
      const inlineReplies = thread.replies?.comments ?? []
      for (const reply of inlineReplies) comments.set(reply.id, scoreYouTubeComment(reply.id, reply.snippet))

      if (thread.snippet.totalReplyCount > inlineReplies.length) {
        let replyPageToken = ''
        do {
          const replies = await fetchYouTubeJson<RepliesResponse>(
            'comments',
            { part: 'snippet', parentId: topLevel.id, maxResults: '100', textFormat: 'plainText', ...(replyPageToken ? { pageToken: replyPageToken } : {}) },
            signal,
          )
          for (const reply of replies.items ?? []) comments.set(reply.id, scoreYouTubeComment(reply.id, reply.snippet))
          replyPageToken = replies.nextPageToken ?? ''
          onProgress([...comments.values()])
        } while (replyPageToken)
      }
    }
    pageToken = page.nextPageToken ?? ''
    onProgress([...comments.values()])
  } while (pageToken)
  return [...comments.values()]
}

async function fetchPopularVideos(signal?: AbortSignal): Promise<YouTubeVideo[]> {
  const params = {
    part: 'snippet,statistics',
    chart: 'mostPopular',
    regionCode: 'US',
    maxResults: '12',
  }
  const payload = await fetchYouTubeJson<YouTubeApiResponse>('videos', params, signal)
  return (payload.items ?? []).map((item) => ({
    id: item.id,
    title: item.snippet.title,
    channelTitle: item.snippet.channelTitle,
    publishedAt: item.snippet.publishedAt,
    thumbnail: item.snippet.thumbnails.high?.url ?? item.snippet.thumbnails.medium?.url ?? item.snippet.thumbnails.default?.url ?? '',
    viewCount: item.statistics?.viewCount,
    likeCount: item.statistics?.likeCount,
    commentCount: item.statistics?.commentCount,
  }))
}

function YouTubeCommentCard({ comment, emphasis }: { comment: YouTubeComment; emphasis?: string }) {
  return (
    <article className={`youtube-comment-card ${emphasis ? `emphasis-${emphasis}` : ''}`}>
      {comment.avatar ? <img className="comment-avatar" src={comment.avatar} alt="" /> : <span className="comment-avatar comment-avatar-fallback">{comment.author.slice(0, 1).toUpperCase()}</span>}
      <div className="youtube-comment-content">
        <div className="youtube-comment-meta"><strong>{comment.author}</strong><time>{new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(new Date(comment.publishedAt))}</time></div>
        {emphasis && <span className={`comment-emphasis-label ${emphasis}`}>{emphasis === 'positive' ? 'Top positive' : 'Top negative'}</span>}
        <p>{comment.text}</p>
        <div className="youtube-comment-footer"><span className={`comment-tone ${comment.sentiment}`}>{comment.sentiment}</span><span>{comment.score > 0 ? '+' : ''}{comment.score} score</span><span>♥ {formatNumber(String(comment.likeCount))} likes</span></div>
      </div>
    </article>
  )
}

function YouTubeDashboard() {
  const [videoUrl, setVideoUrl] = useState('')
  const [selectedVideoId, setSelectedVideoId] = useState('')
  const [analysisAttempt, setAnalysisAttempt] = useState(0)
  const [videoDetails, setVideoDetails] = useState<YouTubeVideoDetails | null>(null)
  const [videoLoading, setVideoLoading] = useState(false)
  const [videoError, setVideoError] = useState('')
  const [comments, setComments] = useState<YouTubeComment[]>([])
  const [commentsLoading, setCommentsLoading] = useState(false)
  const [commentsError, setCommentsError] = useState('')
  const [commentsFetched, setCommentsFetched] = useState(0)
  const [shownCommentCount, setShownCommentCount] = useState(50)
  const [urlError, setUrlError] = useState('')
  const [videos, setVideos] = useState<YouTubeVideo[]>([])
  const [apiStatus, setApiStatus] = useState<{ youtube: boolean; news: boolean } | null>(null)
  const [loadingVideos, setLoadingVideos] = useState(true)
  const [videosError, setVideosError] = useState('')

  const sentimentSummary = useMemo(() => {
    const positive = comments.filter((comment) => comment.sentiment === 'positive').length
    const negative = comments.filter((comment) => comment.sentiment === 'negative').length
    const neutral = comments.length - positive - negative
    const mostPositive = comments.filter((comment) => comment.sentiment === 'positive').sort((a, b) => b.score - a.score)[0]
    const mostNegative = comments.filter((comment) => comment.sentiment === 'negative').sort((a, b) => a.score - b.score)[0]
    return { positive, negative, neutral, mostPositive, mostNegative }
  }, [comments])

  const refreshPopularVideos = async () => {
    setVideosError('')
    setLoadingVideos(true)
    try {
      setVideos(await fetchPopularVideos())
    } catch (error) {
      setVideosError(error instanceof Error ? error.message : 'Unable to load YouTube videos right now.')
    } finally {
      setLoadingVideos(false)
    }
  }

  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/status', { signal: controller.signal })
      .then((response) => response.json())
      .then((status: { youtube: boolean; news: boolean }) => setApiStatus(status))
      .catch(() => setApiStatus({ youtube: false, news: false }))
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const timer = window.setInterval(() => {
      fetchPopularVideos()
        .then(setVideos)
        .catch((error: unknown) => setVideosError(error instanceof Error ? error.message : 'Unable to refresh YouTube videos.'))
    }, 5 * 60 * 1000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    fetchPopularVideos(controller.signal)
      .then(setVideos)
      .catch((error: unknown) => {
        if (error instanceof Error && error.name !== 'AbortError') setVideosError(error.message)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingVideos(false)
      })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (!selectedVideoId) return
    const controller = new AbortController()
    const { signal } = controller

    fetchVideoDetails(selectedVideoId, signal)
      .then(setVideoDetails)
      .catch((error: unknown) => {
        if (error instanceof Error && error.name !== 'AbortError') setVideoError(error.message)
      })
      .finally(() => {
        if (!signal.aborted) setVideoLoading(false)
      })

    fetchAllVideoComments(selectedVideoId, signal, (partialComments) => {
      setCommentsFetched(partialComments.length)
      setComments(partialComments)
    })
      .then(setComments)
      .catch((error: unknown) => {
        if (error instanceof Error && error.name !== 'AbortError' && !error.message.toLowerCase().includes('comments are unavailable')) {
          setCommentsError('Could not load comments for this video. Check YouTube API access and try again.')
        }
      })
      .finally(() => {
        if (!signal.aborted) setCommentsLoading(false)
      })

    return () => controller.abort()
  }, [selectedVideoId, analysisAttempt])

  const submitVideoUrl = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const id = parseYouTubeVideoId(videoUrl)
    if (!id) {
      setSelectedVideoId('')
      setUrlError('Paste a valid YouTube video link to preview it.')
      return
    }
    setSelectedVideoId(id)
    setUrlError('')
    setVideoDetails(null)
    setVideoError('')
    setComments([])
    setCommentsError('')
    setCommentsFetched(0)
    setShownCommentCount(50)
    setVideoLoading(true
    )
    setCommentsLoading(true)
    setAnalysisAttempt((attempt) => attempt + 1)
  }

  return (
    <div className="youtube-page">
      <section className="youtube-heading">
        <div>
          <div className="greeting"><span className="live-dot" /> YOUTUBE CHANNEL</div>
          <h1><span className="youtube-title-icon" style={{ color: '#B91C1C', background: '#FEE2E2', border: '1px solid #F3B6B6' }}><CirclePlay size={23} fill="currentColor" style={{ color: '#B91C1C', stroke: '#B91C1C' }} /></span> YouTube <span className="youtube-live-pill"><span /> LIVE DATA</span></h1>
          <p>Preview a video and discover what’s trending with top creators.</p>
        </div>
        <button className="filter-button youtube-refresh" onClick={refreshPopularVideos} disabled={!apiStatus?.youtube || loadingVideos}>
          <Activity size={14} /> {loadingVideos ? 'Updating…' : 'Refresh videos'}
        </button>
      </section>

      <section className="youtube-link-panel panel">
        <div className="youtube-link-copy"><span className="youtube-link-icon" style={{ color: '#B91C1C', background: '#FEE2E2', border: '1px solid #F3B6B6' }}><CirclePlay size={20} fill="currentColor" style={{ color: '#B91C1C', stroke: '#B91C1C' }} /></span><div><h2>Watch a YouTube video</h2><p>Paste a public video URL to preview it here.</p></div></div>
        <form className="youtube-url-form" onSubmit={submitVideoUrl}>
          <label className="youtube-url-input"><Video size={16} /><input type="url" value={videoUrl} onChange={(event) => setVideoUrl(event.target.value)} placeholder="Paste a YouTube video URL…" aria-label="YouTube video URL" /><button type="submit"><Play size={14} fill="currentColor" /> Show video</button></label>
          {urlError && <p className="youtube-url-error" role="alert">{urlError}</p>}
        </form>
      </section>

      {selectedVideoId && <>
        <section className="youtube-preview panel">
          <div className="youtube-section-heading"><div><h2>Video preview</h2><p>Video player provided by YouTube</p></div><a href={`https://www.youtube.com/watch?v=${selectedVideoId}`} target="_blank" rel="noreferrer" className="open-youtube-link">Open on YouTube <ExternalLink size={13} /></a></div>
          <div className="youtube-player-wrap"><iframe src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(selectedVideoId)}`} title="YouTube video preview" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen /></div>
        </section>

        {apiStatus && !apiStatus.youtube && <div className="youtube-setup-note"><CirclePlay size={18} /><div><strong>Connect YouTube to fetch video details and comments</strong><p>Add <code>YOUTUBE_API_KEY</code> to the server <code>.env</code> file, enable YouTube Data API v3, and restart the app. Public comments only are available; videos with disabled comments cannot be analyzed.</p></div></div>}

        {(videoLoading || videoError || videoDetails) && <section className="youtube-video-details panel">
          <div className="youtube-section-heading"><div><h2>Full video details</h2><p>Live information from YouTube Data API</p></div>{videoLoading && <span className="loading-inline"><span className="loader-dot" /> Loading details…</span>}</div>
          {videoError && <div className="youtube-error" role="alert">{videoError}</div>}
          {videoDetails && <div className="video-detail-layout">
            <img className="video-detail-image" src={videoDetails.snippet.thumbnails.high?.url ?? videoDetails.snippet.thumbnails.medium?.url ?? videoDetails.snippet.thumbnails.default?.url ?? ''} alt="Video thumbnail" />
            <div className="video-detail-main">
              <h3>{videoDetails.snippet.title}</h3>
              <a className="video-channel-link" href={`https://www.youtube.com/channel/${videoDetails.snippet.channelId}`} target="_blank" rel="noreferrer">{videoDetails.snippet.channelTitle} <ExternalLink size={12} /></a>
              <div className="video-stat-grid"><div><strong>{formatNumber(videoDetails.statistics.viewCount)}</strong><span>Views</span></div><div><strong>{formatNumber(videoDetails.statistics.likeCount)}</strong><span>Likes</span></div><div><strong>{formatNumber(videoDetails.statistics.commentCount)}</strong><span>YouTube comments</span></div><div><strong>{formatDuration(videoDetails.contentDetails.duration)}</strong><span>Duration</span></div></div>
              <div className="video-metadata-line"><span>Published</span><strong>{new Intl.DateTimeFormat('en', { dateStyle: 'long' }).format(new Date(videoDetails.snippet.publishedAt))}</strong>{videoDetails.snippet.categoryId && <><span>Category ID</span><strong>{videoDetails.snippet.categoryId}</strong></>}</div>
              <details className="video-description" open><summary>Description</summary><p>{videoDetails.snippet.description || 'No description provided.'}</p></details>
              {videoDetails.snippet.tags?.length ? <div className="video-tags"><span>Tags</span>{videoDetails.snippet.tags.map((tag) => <span className="video-tag" key={tag}>{tag}</span>)}</div> : null}
            </div>
          </div>}
        </section>}

        {apiStatus?.youtube && <section className="youtube-comments-panel panel">
          <div className="youtube-section-heading"><div><h2>Comment sentiment</h2><p>{commentsLoading ? `Fetching all public comments and replies · ${formatNumber(String(commentsFetched))} loaded` : `${formatNumber(String(comments.length))} public comments and replies analyzed`}</p></div><span className="sentiment-method-pill">English lexicon estimate</span></div>
          {commentsLoading && <div className="comment-fetch-progress"><span className="loader-dot" /><span>Loading every comment page and scoring comments…</span><strong>{formatNumber(String(commentsFetched))}</strong></div>}
          {commentsError && <div className="youtube-error" role="alert"><span>{commentsError}{comments.length > 0 ? ' Showing comments fetched before the error.' : ''}</span></div>}
          {comments.length > 0 && (
            <>
              <div className="sentiment-summary-grid"><div className="sentiment-summary-card positive-summary"><span>Positive</span><strong>{formatNumber(String(sentimentSummary.positive))}</strong><small>{(sentimentSummary.positive / comments.length * 100).toFixed(1)}% of comments</small></div><div className="sentiment-summary-card neutral-summary"><span>Neutral</span><strong>{formatNumber(String(sentimentSummary.neutral))}</strong><small>{(sentimentSummary.neutral / comments.length * 100).toFixed(1)}% of comments</small></div><div className="sentiment-summary-card negative-summary"><span>Negative</span><strong>{formatNumber(String(sentimentSummary.negative))}</strong><small>{(sentimentSummary.negative / comments.length * 100).toFixed(1)}% of comments</small></div></div>
              <div className="top-comments-grid">{sentimentSummary.mostPositive ? <div className="top-comment-block"><div className="top-comment-heading positive-heading"><span>✦</span> Top positive comment</div><YouTubeCommentCard comment={sentimentSummary.mostPositive} emphasis="positive" /></div> : <div className="top-comment-block"><div className="top-comment-heading positive-heading">No positive comment detected</div></div>}{sentimentSummary.mostNegative ? <div className="top-comment-block"><div className="top-comment-heading negative-heading"><span>↘</span> Top negative comment</div><YouTubeCommentCard comment={sentimentSummary.mostNegative} emphasis="negative" /></div> : <div className="top-comment-block"><div className="top-comment-heading negative-heading">No negative comment detected</div></div>}</div>
              <div className="all-comments-header"><div><h3>All comments</h3><span>Sorted by YouTube’s returned order</span></div><span>{comments.length.toLocaleString()} total</span></div>
              <div className="all-comments-list">{comments.slice(0, shownCommentCount).map((comment) => <YouTubeCommentCard comment={comment} key={comment.id} />)}</div>
              {shownCommentCount < comments.length && <button className="show-more-comments" onClick={() => setShownCommentCount((count) => count + 50)}>Show 50 more comments <ChevronDown size={14} /></button>}
            </>
          )}
          {!commentsLoading && !commentsError && comments.length === 0 && <div className="youtube-empty"><MessageCircle size={23} /><p>No public comments were returned for this video.</p></div>}
          <div className="comment-analysis-disclaimer">Sentiment is an automated English-language estimate. Sarcasm, slang, context, non-English text, and YouTube’s public-comment availability can affect the results.</div>
        </section>}
      </>}

      <section className="youtube-popular panel">
        <div className="youtube-section-heading"><div><h2>Popular videos & top creators</h2><p>Currently popular videos on YouTube · United States</p></div><span className="api-live-indicator"><span /> YouTube Data API</span></div>
        {apiStatus && !apiStatus.youtube && <div className="youtube-setup-note"><CirclePlay size={18} /><div><strong>Connect live YouTube data</strong><p>Add <code>YOUTUBE_API_KEY</code> to the server <code>.env</code> file, then restart the app. The key stays server-side.</p></div></div>}
        {videosError && <div className="youtube-error" role="alert"><span>{videosError}</span><button onClick={refreshPopularVideos}>Try again</button></div>}
        {loadingVideos && <div className="youtube-loading"><span className="loader-dot" /> Loading live popular videos…</div>}
        {!loadingVideos && videos.length > 0 && <div className="youtube-video-grid">{videos.map((video, index) => <a className="youtube-video-card" href={`https://www.youtube.com/watch?v=${video.id}`} target="_blank" rel="noreferrer" key={video.id}><div className="youtube-thumb"><img src={video.thumbnail} alt="" loading="lazy" /><span className="video-rank">#{index + 1}</span><span className="video-play"><Play size={17} fill="currentColor" /></span></div><div className="creator-avatar">{video.channelTitle.slice(0, 1).toUpperCase()}</div><div className="youtube-video-info"><h3>{video.title}</h3><span>{video.channelTitle}</span><small>{formatViewCount(video.viewCount)} <i>·</i> {new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(new Date(video.publishedAt))}</small></div><ExternalLink className="video-external" size={14} /></a>)}</div>}
        {!loadingVideos && apiStatus?.youtube && !videosError && videos.length === 0 && <div className="youtube-empty"><CirclePlay size={25} /><p>No popular videos were returned. Try refreshing in a moment.</p></div>}
        <div className="youtube-data-footnote"><Check size={13} /> Video ranking, titles, creators, view counts and thumbnails are fetched live from YouTube when an API key is configured.</div>
      </section>
    </div>
  )
}

function TopicSearchDashboard({ type }: { type: 'News' | 'Product' | 'Movies' | 'Memes' }) {
  const isNews = type === 'News'
  const isMovies = type === 'Movies'
  const isProduct = type === 'Product'
  const isMemes = type === 'Memes'
  const [query, setQuery] = useState(isNews ? 'viral news' : '')
  const [submittedQuery, setSubmittedQuery] = useState('')
  const [articles, setArticles] = useState<NewsArticle[]>([])
  const [products, setProducts] = useState<ProductResult[]>([])
  const [movies, setMovies] = useState<MovieResult[]>([])
  const [productVideos, setProductVideos] = useState<YouTubeVideo[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const sectionAvatarStyle = isNews
    ? { color: '#1D4ED8', background: '#DBEAFE', border: '1px solid #A9C7F7' }
    : isMovies
      ? { color: '#166534', background: '#DCFCE7', border: '1px solid #A7DDB9' }
      : isMemes
        ? { color: '#8A6415', background: '#FFF1BF', border: '1px solid #E7C96B' }
        : { color: '#6D28D9', background: '#EDE9FE', border: '1px solid #C4B5FD' }

  const runSearch = useCallback(async (searchTerm: string) => {
    const term = searchTerm.trim()
    if (!term) {
      setError(isNews ? 'Enter a topic, person, or company to find news.' : `Enter a ${isMovies ? 'movie' : isMemes ? 'hashtag, creator name, or YouTube URL' : 'product or brand'} name to search.`)
      return
    }
    setSubmittedQuery(term)
    setError('')
    setArticles([])
    setProducts([])
    setMovies([])
    setProductVideos([])
    setLoading(true)
    try {
      if (isNews) {
        const params = new URLSearchParams({ q: term })
        const response = await fetch(`/api/news/search?${params}`)
        const payload = await readJsonResponse<GNewsResponse>(response)
        if (!response.ok) throw new Error(payload.error || 'News search could not be completed. Check the API connection and try again.')
        setArticles(payload.articles ?? [])
      } else if (isProduct) {
        const response = await fetch(`/api/products/search?${new URLSearchParams({ q: term })}`)
        const payload = await response.json() as { products?: ProductResult[]; error?: string }
        if (!response.ok) throw new Error(payload.error || 'Product search failed. Check the shopping API connection.')
        setProducts(payload.products ?? [])
      } else if (isMovies) {
        const response = await fetch(`/api/movies/search?${new URLSearchParams({ query: term })}`)
        const payload = await response.json() as { movies?: MovieResult[]; error?: string }
        if (!response.ok) throw new Error(payload.error || 'Movie search failed. Check the TMDB API connection.')
        setMovies(payload.movies ?? [])
      } else {
        const directVideoId = isMemes ? parseYouTubeVideoId(term) : null
        if (isMemes && /^https?:\/\//i.test(term) && !directVideoId) {
          throw new Error('Paste a valid YouTube video URL, or search using a hashtag or creator name.')
        }
        if (directVideoId) {
          const video = await fetchVideoDetails(directVideoId)
          setProductVideos([{
            id: video.id,
            title: video.snippet.title,
            channelTitle: video.snippet.channelTitle,
            publishedAt: video.snippet.publishedAt,
            thumbnail: video.snippet.thumbnails.high?.url ?? video.snippet.thumbnails.medium?.url ?? video.snippet.thumbnails.default?.url ?? '',
            viewCount: video.statistics.viewCount,
            likeCount: video.statistics.likeCount,
            commentCount: video.statistics.commentCount,
          }])
          return
        }
        const searchPayload = await fetchYouTubeJson<YouTubeSearchResponse>('search', { part: 'snippet', type: 'video', order: 'viewCount', maxResults: '12', q: term })
        const results = (searchPayload.items ?? []).filter((item) => item.id.videoId)
        const ids = results.map((item) => item.id.videoId as string)
        const statsPayload = ids.length
          ? await fetchYouTubeJson<YouTubeSearchVideoResponse>('videos', { part: 'statistics', id: ids.join(',') })
          : { items: [] }
        const statsById = new Map((statsPayload.items ?? []).map((video) => [video.id, video.statistics]))
        setProductVideos(results.map((item) => ({
          id: item.id.videoId as string,
          title: item.snippet.title,
          channelTitle: item.snippet.channelTitle,
          publishedAt: item.snippet.publishedAt,
          thumbnail: item.snippet.thumbnails.high?.url ?? item.snippet.thumbnails.medium?.url ?? item.snippet.thumbnails.default?.url ?? '',
          viewCount: statsById.get(item.id.videoId as string)?.viewCount,
          likeCount: statsById.get(item.id.videoId as string)?.likeCount,
          commentCount: statsById.get(item.id.videoId as string)?.commentCount,
        })))
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Search failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }, [isNews, isMovies, isProduct, isMemes])

  useEffect(() => {
    if (!submittedQuery) return
    const timer = window.setInterval(() => void runSearch(submittedQuery), 5 * 60 * 1000)
    return () => window.clearInterval(timer)
  }, [submittedQuery, runSearch])

  const search = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void runSearch(query)
  }

  return (
    <div className="youtube-page topic-search-page">
      <section className="youtube-heading">
        <div>
          <div className="greeting"><span className="live-dot" /> {isNews ? 'LIVE NEWS DISCOVERY' : isMovies ? 'MOVIE DISCOVERY' : isMemes ? 'MEME DISCOVERY' : 'PRODUCT DISCOVERY'}</div>
          <h1><span style={sectionAvatarStyle} className={`topic-title-icon ${isNews ? 'news-title-icon' : isMovies ? 'movie-title-icon' : isMemes ? 'meme-title-icon' : 'product-title-icon'}`}>{isNews ? <Newspaper size={22} /> : isMovies ? <Clapperboard size={22} /> : isMemes ? <Laugh size={22} /> : <Package size={22} />}</span>{isNews ? 'News search' : isMovies ? 'Movie search' : isMemes ? 'Meme search' : 'Product search'} <span className="youtube-live-pill"><span /> LIVE SEARCH</span></h1>
          <p>{isNews ? 'Find fresh, widely covered stories by topic, person, or company.' : isMovies ? 'Search TMDB’s movie database for titles, release dates, ratings, and posters.' : isMemes ? 'Find meme videos by hashtag or creator, or paste a YouTube video link.' : 'Search live Google Shopping listings by product name or brand.'}</p>
        </div>
      </section>

      <section className="topic-search-panel panel">
        <div className="youtube-link-copy"><span style={sectionAvatarStyle} className={`youtube-link-icon ${isNews ? 'news-search-icon' : isMovies ? 'movie-search-icon' : isMemes ? 'meme-search-icon' : 'product-search-icon'}`}>{isNews ? <Newspaper size={19} /> : isMovies ? <Clapperboard size={19} /> : isMemes ? <Laugh size={19} /> : <Package size={19} />}</span><div><h2>{isNews ? 'Search news by name or topic' : isMovies ? 'Search movie titles' : isMemes ? 'Search memes or open a video' : 'Find products and prices'}</h2><p>{isNews ? 'Try a person, company, event, or “viral news”.' : isMovies ? 'Search the movie catalog by title.' : isMemes ? 'Use a hashtag, creator name, or YouTube video URL.' : 'Compare live listings from Google Shopping.'}</p></div></div>
        <form className="youtube-url-form topic-search-form" onSubmit={search}>
          <label className="youtube-url-input"><Search size={16} /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={isNews ? 'Search names, topics, viral news…' : isMovies ? 'Search movie titles…' : isMemes ? 'Try #memes, a creator name, or YouTube URL…' : 'Search product or brand names…'} aria-label={isNews ? 'Search news by name or topic' : isMovies ? 'Search by movie title' : isMemes ? 'Search by meme hashtag, creator, or URL' : 'Search by product or brand name'} /><button type="submit" disabled={loading}><Search size={14} /> {loading ? 'Searching…' : 'Search'}</button></label>
        </form>
      </section>

      {!submittedQuery && <section className="product-suggestions-section"><div className="product-suggestions-heading"><div><h2>{isNews ? 'Popular viral news searches' : isMovies ? 'Popular movie searches' : isMemes ? 'Popular meme searches' : 'Popular product searches'}</h2><p>{isNews ? 'Choose a topic to find fresh stories and trending coverage.' : isMovies ? 'Choose a title to search TMDB for movie details and posters.' : isMemes ? 'Choose a hashtag or meme search to find popular videos.' : 'Choose a product name to find live shopping listings.'}</p></div><span>10 QUICK SEARCHES</span></div><div className="product-suggestions-grid">{(isNews ? newsSuggestions : isMovies ? movieSuggestions : isMemes ? memeSuggestions : productSuggestions).map((suggestion, index) => <button className="product-suggestion-card" key={suggestion.name} onClick={() => { setQuery(suggestion.name); void runSearch(suggestion.name) }} disabled={loading}><span className="product-suggestion-rank">{String(index + 1).padStart(2, '0')}</span><span className="product-suggestion-image"><img src={suggestion.image} alt={suggestion.name} loading="lazy" /></span><span className="product-suggestion-copy"><strong>{suggestion.name}</strong><small>{suggestion.category}</small></span><Search className="product-suggestion-search" size={14} /></button>)}</div></section>}

      {error && <div className="youtube-error" role="alert">{error}</div>}
      {loading && <div className="topic-search-loading"><span className="loader-dot" /> Finding live {isNews ? 'news stories' : isMovies ? 'movie titles' : isMemes ? 'meme videos' : 'shopping listings'} for “{submittedQuery}”…</div>}
      {!loading && submittedQuery && !error && isNews && articles.length === 0 && <div className="youtube-empty panel"><Newspaper size={24} /><p>No recent articles matched “{submittedQuery}”. Try a broader search.</p></div>}
      {!loading && submittedQuery && !error && isNews && articles.length > 0 && <section className="topic-results panel"><div className="youtube-section-heading"><div><h2>Latest coverage for “{submittedQuery}”</h2><p>{articles.length} fresh articles from news publishers</p></div><span className="api-live-indicator"><span /> GNews</span></div><div className="news-results-grid">{articles.map((article) => <a className="news-result-card" href={article.url} target="_blank" rel="noreferrer" key={article.url}><div className="news-result-image">{article.image ? <img src={article.image} alt="" loading="lazy" /> : <Newspaper size={23} />}</div><div className="news-result-copy"><span className="news-source">{article.source.name} <i>·</i> {new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(article.publishedAt))}</span><h3>{article.title}</h3><p>{article.description || 'Open the article for the full story.'}</p><span className="news-read-link">Read story <ExternalLink size={12} /></span></div></a>)}</div></section>}
      {!loading && submittedQuery && !error && isProduct && products.length === 0 && <div className="youtube-empty panel"><Package size={24} /><p>No shopping listings found for “{submittedQuery}”. Try another product name.</p></div>}
      {!loading && submittedQuery && !error && isProduct && products.length > 0 && <section className="topic-results panel"><div className="youtube-section-heading"><div><h2>Shopping results for “{submittedQuery}”</h2><p>{products.length} live product listings with prices and seller details</p></div><span className="api-live-indicator"><span /> SerpApi Shopping</span></div><div className="shopping-results-grid">{products.map((product) => <a className="shopping-result-card" href={product.link || undefined} target="_blank" rel="noreferrer" key={product.id}><div className="shopping-result-image">{product.thumbnail ? <img src={product.thumbnail} alt={product.title} loading="lazy" /> : <ShoppingBag size={26} />}</div><div className="shopping-result-copy"><span className="shopping-source">{product.source}</span><h3>{product.title}</h3><strong className="shopping-price">{formatRupeePrice(product.price, product.extractedPrice)}</strong>{product.rating !== null && <span className="shopping-rating"><Star size={12} fill="currentColor" /> {product.rating.toFixed(1)}{product.reviews !== null && ` · ${product.reviews.toLocaleString()} reviews`}</span>}{product.delivery && <small>{product.delivery}</small>}</div><ExternalLink size={14} className="shopping-external" /></a>)}</div></section>}
      {!loading && submittedQuery && !error && isMovies && movies.length === 0 && <div className="youtube-empty panel"><Clapperboard size={24} /><p>No movie titles found for “{submittedQuery}”. Try another title.</p></div>}
      {!loading && submittedQuery && !error && isMovies && movies.length > 0 && <section className="topic-results panel"><div className="youtube-section-heading"><div><h2>Movie matches for “{submittedQuery}”</h2><p>{movies.length} results from The Movie Database (TMDB)</p></div><span className="api-live-indicator"><span /> TMDB</span></div><div className="movie-results-grid">{movies.map((movie) => <article className="movie-result-card" key={movie.id}><div className="movie-result-poster">{movie.poster ? <img src={movie.poster} alt={`${movie.title} poster`} loading="lazy" /> : <Clapperboard size={30} />}</div><div className="movie-result-copy"><h3>{movie.title}</h3><div className="movie-meta-line">{movie.releaseDate && <span>{movie.releaseDate.slice(0, 4)}</span>}{movie.rating !== null && <span className="movie-rating"><Star size={12} fill="currentColor" /> {movie.rating.toFixed(1)} <small>({movie.voteCount.toLocaleString()} votes)</small></span>}</div><p>{movie.overview || 'No overview is available for this title.'}</p><a href={`https://www.themoviedb.org/movie/${movie.id}`} target="_blank" rel="noreferrer">View TMDB details <ExternalLink size={12} /></a></div></article>)}</div></section>}
      {!loading && submittedQuery && !error && isMemes && productVideos.length === 0 && <div className="youtube-empty panel"><Laugh size={24} /><p>No popular meme videos found for “{submittedQuery}”. Try a different hashtag or creator name.</p></div>}
      {!loading && submittedQuery && !error && isMemes && productVideos.length > 0 && <section className="topic-results panel"><div className="youtube-section-heading"><div><h2>Meme videos for “{submittedQuery}”</h2><p>{productVideos.length} videos ordered by view count</p></div><span className="api-live-indicator"><span /> YouTube Data API</span></div><div className="youtube-video-grid">{productVideos.map((video, index) => <a className="youtube-video-card" href={`https://www.youtube.com/watch?v=${video.id}`} target="_blank" rel="noreferrer" key={video.id}><div className="youtube-thumb"><img src={video.thumbnail} alt="" loading="lazy" /><span className="video-rank">#{index + 1}</span><span className="video-play"><Play size={17} fill="currentColor" /></span></div><div className="creator-avatar">{video.channelTitle.slice(0, 1).toUpperCase()}</div><div className="youtube-video-info"><h3>{video.title}</h3><span>{video.channelTitle}</span><small>{formatViewCount(video.viewCount)} <i>·</i> {new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(new Date(video.publishedAt))}</small></div><ExternalLink className="video-external" size={14} /></a>)}</div></section>}
    </div>
  )
}

type AssistantMessage = { role: 'assistant' | 'user'; text: string; mode?: 'ai' | 'local' }

function AIInsightsDashboard() {
  const [topic, setTopic] = useState('')
  const [question, setQuestion] = useState('')
  const [context, setContext] = useState('')
  const [aiConfigured, setAiConfigured] = useState(false)
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [messages, setMessages] = useState<AssistantMessage[]>([{ role: 'assistant', text: 'Ask about audience sentiment, trends, risks, opportunities, or a recommended response strategy.' }])
  useEffect(() => { fetch('/api/status').then((response) => response.json()).then((status) => setAiConfigured(Boolean(status.ai))).catch(() => setAiConfigured(false)) }, [])
  const loadContext = async (event: FormEvent) => {
    event.preventDefault(); const term = topic.trim(); if (!term) return
    setLoading(true); setError('')
    try {
      const [youtubeResult, newsResult] = await Promise.allSettled([fetchYouTubeJson<YouTubeSearchResponse>('search', { part: 'snippet', type: 'video', order: 'viewCount', maxResults: '8', q: term }), fetch(`/api/news/search?${new URLSearchParams({ q: term })}`).then(async (response) => { const payload = await readJsonResponse<GNewsResponse>(response); if (!response.ok) throw new Error(payload.error || 'News search failed.'); return payload.articles ?? [] })])
      const videos = youtubeResult.status === 'fulfilled' ? (youtubeResult.value.items ?? []).slice(0, 8).map((item) => `${item.snippet.title} — ${item.snippet.channelTitle}`) : []
      const articles = newsResult.status === 'fulfilled' ? newsResult.value.slice(0, 10).map((article) => `${article.title} — ${article.source.name}`) : []
      setContext(JSON.stringify({ topic: term, youtubeVideos: videos, newsArticles: articles }, null, 2))
      setMessages((current) => [...current, { role: 'assistant', text: `Live context loaded for “${term}”: ${videos.length} YouTube results and ${articles.length} news articles.` }])
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'Could not load analytics context.') } finally { setLoading(false) }
  }
  const ask = async (event?: FormEvent, prompt?: string) => {
    event?.preventDefault(); const text = (prompt || question).trim(); if (!text || sending) return
    setQuestion(''); setError(''); setMessages((current) => [...current, { role: 'user', text }]); setSending(true)
    try {
      const response = await fetch('/api/ai/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question: text, context }) })
      const payload = await response.json() as { answer?: string; mode?: 'ai' | 'local'; error?: string }
      if (!response.ok) throw new Error(payload.error || 'The analytics assistant could not answer.')
      setMessages((current) => [...current, { role: 'assistant', text: payload.answer || 'No answer was returned.', mode: payload.mode }])
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'The analytics assistant is unavailable.') } finally { setSending(false) }
  }
  const suggestions = ['Summarize the current social and news picture', 'What are the biggest opportunities?', 'What risks should I watch for?', 'Recommend a response strategy']
  return <div className="ai-insights-page">
    <section className="page-heading ai-heading"><div><div className="greeting"><span className="live-dot" /> ADVANCED ANALYTICS</div><h1>AI Insights Assistant <span className="wave">✦</span></h1><p>Ask evidence-based questions about live YouTube and news coverage.</p></div><span className="ai-provider-pill"><Bot size={14} /> {aiConfigured ? 'AI provider connected' : 'Local analytics mode'}</span></section>
    <section className="ai-context-panel panel"><div className="ai-context-copy"><span className="topic-title-icon news-title-icon"><Search size={17} /></span><div><h2>Load live context</h2><p>Search a brand or topic before asking detailed questions.</p></div></div><form className="ai-context-form" onSubmit={loadContext}><div className="youtube-url-input"><Search size={16} /><input value={topic} onChange={(event) => setTopic(event.target.value)} placeholder="Enter a brand or topic…" aria-label="AI analytics topic" /><button type="submit" disabled={loading || !topic.trim()}>{loading ? 'Loading…' : 'Load context'}</button></div></form></section>
    {error && <div className="youtube-error" role="alert">{error}</div>}
    <section className="ai-chat-layout"><aside className="ai-suggestions panel"><div className="panel-header"><div><h2>Ask a question</h2><p>Quick analytics prompts</p></div></div><div className="ai-suggestion-list">{suggestions.map((suggestion) => <button key={suggestion} onClick={() => void ask(undefined, suggestion)} disabled={sending}><Sparkles size={14} /><span>{suggestion}</span><ChevronRight size={14} /></button>)}</div></aside>
      <section className="ai-chat-panel panel"><div className="ai-chat-header"><div><span className="ai-avatar"><Bot size={18} /></span><div><h2>Sentra AI analyst</h2><p>{context ? 'Live context attached' : 'General analytics assistant'}</p></div></div><span className="ai-live-status"><i /> Ready</span></div>
        <div className="ai-message-list" aria-live="polite">{messages.map((message, index) => <article className={`ai-message ${message.role}`} key={`${message.role}-${index}`}><div className="ai-message-avatar">{message.role === 'assistant' ? <Bot size={16} /> : <UserRound size={16} />}</div><div className="ai-message-body"><div className="ai-message-meta"><strong>{message.role === 'assistant' ? 'Sentra AI' : 'You'}</strong>{message.mode && <span>{message.mode === 'ai' ? 'AI' : 'Analytics engine'}</span>}</div><p>{message.text}</p>{message.role === 'assistant' && <button className="ai-copy-button" type="button" onClick={() => void navigator.clipboard?.writeText(message.text)}><Copy size={12} /> Copy</button>}</div></article>)}</div>
        <form className="ai-chat-form" onSubmit={ask}><input value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Ask about the analytics…" aria-label="Question for AI analytics assistant" /><button type="submit" disabled={sending || !question.trim()} aria-label="Send question"><Send size={16} /></button></form>
      </section></section>
  </div>
}

type ApiStatus = { youtube: boolean; news: boolean; products: boolean; movies: boolean; trackedBrand: string; updatedAt: string }

function LiveOverviewDashboard() {
  const [query, setQuery] = useState('')
  const [submittedQuery, setSubmittedQuery] = useState('')
  const [apiStatus, setApiStatus] = useState<ApiStatus | null>(null)
  const [videos, setVideos] = useState<YouTubeVideo[]>([])
  const [articles, setArticles] = useState<NewsArticle[]>([])
  const [comments, setComments] = useState<YouTubeComment[]>([])
  const [loading, setLoading] = useState(false)
  const [sourceErrors, setSourceErrors] = useState<string[]>([])
  const [updatedAt, setUpdatedAt] = useState('')

  useEffect(() => {
    fetch('/api/status')
      .then((response) => response.json() as Promise<ApiStatus>)
      .then((status) => {
        setApiStatus(status)
        if (status.trackedBrand) setQuery((current) => current || status.trackedBrand)
      })
      .catch(() => setApiStatus({ youtube: false, news: false, products: false, movies: false, trackedBrand: '', updatedAt: '' }))
  }, [])

  const fetchLiveData = useCallback(async (term: string, silent = false) => {
    if (!term.trim()) return
    if (!silent) {
      setSubmittedQuery(term.trim())
      setLoading(true)
    }
    const errors: string[] = []
    const [youtubeResult, newsResult] = await Promise.allSettled([
      fetchYouTubeJson<YouTubeSearchResponse>('search', { part: 'snippet', type: 'video', order: 'viewCount', maxResults: '12', q: term.trim() }),
      fetch(`/api/news/search?${new URLSearchParams({ q: term.trim() })}`).then(async (response) => {
        const payload = await readJsonResponse<GNewsResponse>(response)
        if (!response.ok) throw new Error(payload.error || payload.errors?.join(' ') || 'News search failed.')
        return payload.articles ?? []
      }),
    ])

    let foundVideos: YouTubeVideo[] = []
    if (youtubeResult.status === 'fulfilled') {
      const matches = (youtubeResult.value.items ?? []).filter((item) => item.id.videoId)
      const ids = matches.map((item) => item.id.videoId as string)
      try {
        const stats = ids.length
          ? await fetchYouTubeJson<YouTubeSearchVideoResponse>('videos', { part: 'statistics', id: ids.join(',') })
          : { items: [] }
        const statsById = new Map((stats.items ?? []).map((video) => [video.id, video.statistics]))
        foundVideos = matches.map((item) => ({
          id: item.id.videoId as string,
          title: item.snippet.title,
          channelTitle: item.snippet.channelTitle,
          publishedAt: item.snippet.publishedAt,
          thumbnail: item.snippet.thumbnails.high?.url ?? item.snippet.thumbnails.medium?.url ?? item.snippet.thumbnails.default?.url ?? '',
          viewCount: statsById.get(item.id.videoId as string)?.viewCount,
          likeCount: statsById.get(item.id.videoId as string)?.likeCount,
          commentCount: statsById.get(item.id.videoId as string)?.commentCount,
        }))
      } catch (error) {
        errors.push(error instanceof Error ? error.message : 'Could not load YouTube statistics.')
      }
    } else {
      errors.push(youtubeResult.reason instanceof Error ? youtubeResult.reason.message : 'YouTube search failed.')
    }
    setVideos(foundVideos)

    if (newsResult.status === 'fulfilled') setArticles(newsResult.value)
    else errors.push(newsResult.reason instanceof Error ? newsResult.reason.message : 'News search failed.')

    const sampledVideos = foundVideos.slice(0, 3)
    const commentPages = await Promise.allSettled(sampledVideos.map((video) =>
      fetchYouTubeJson<CommentThreadResponse>('commentThreads', { part: 'snippet', videoId: video.id, maxResults: '100', order: 'relevance', textFormat: 'plainText' }),
    ))
    const sampledComments: YouTubeComment[] = []
    commentPages.forEach((result) => {
      if (result.status === 'fulfilled') {
        for (const thread of result.value.items ?? []) {
          const top = thread.snippet.topLevelComment
          sampledComments.push(scoreYouTubeComment(top.id, top.snippet))
        }
      } else if (result.reason instanceof Error) errors.push(result.reason.message)
    })
    setComments(sampledComments)
    setSourceErrors([...new Set(errors)])
    setUpdatedAt(new Date().toISOString())
    setLoading(false)
  }, [])

  useEffect(() => {
    if (!submittedQuery) return
    const timer = window.setInterval(() => void fetchLiveData(submittedQuery, true), 5 * 60 * 1000)
    return () => window.clearInterval(timer)
  }, [submittedQuery, fetchLiveData])

  const sentimentCounts = useMemo(() => {
    const positive = comments.filter((comment) => comment.sentiment === 'positive').length
    const negative = comments.filter((comment) => comment.sentiment === 'negative').length
    return { positive, negative, neutral: comments.length - positive - negative }
  }, [comments])

  const totals = useMemo(() => videos.reduce((summary, video) => {
    summary.views += Number(video.viewCount) || 0
    summary.likes += Number(video.likeCount) || 0
    return summary
  }, { views: 0, likes: 0 }), [videos])

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void fetchLiveData(query)
  }

  return (
    <div className="live-overview">
      <section className="page-heading live-overview-heading">
        <div><div className="greeting"><span className="live-dot" /> LIVE DATA WORKSPACE</div><h1>Live social pulse <span className="wave">✦</span></h1><p>Search your brand or topic to load current YouTube and news data.</p>
        </div>
        {updatedAt && <span className="last-updated-pill"><span /> Updated {new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit', second: '2-digit' }).format(new Date(updatedAt))} · refreshes every 5 min</span>}
      </section>

      <section className="live-query-panel panel">
        <div className="live-query-copy"><h2>What should Sentra track?</h2><p>Use a brand name, person, hashtag, or topic.</p></div>
        <form className="live-query-form" onSubmit={handleSearch}><label className="youtube-url-input"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Enter a brand or topic…" aria-label="Brand or topic to track" /><button type="submit" disabled={loading || !query.trim()}>{loading ? 'Loading…' : 'Load live data'}</button></label></form>
      </section>

      <div className="source-connection-row"><span className={`source-connection ${apiStatus?.youtube ? 'configured' : ''}`}><i /> YouTube {apiStatus?.youtube ? 'key configured' : 'API key needed'}</span><span className={`source-connection ${apiStatus?.news ? 'configured' : ''}`}><i /> News {apiStatus?.news ? 'key configured' : 'API key needed'}</span><span className={`source-connection ${apiStatus?.products ? 'configured' : ''}`}><i /> Shopping {apiStatus?.products ? 'key configured' : 'API key needed'}</span><span className={`source-connection ${apiStatus?.movies ? 'configured' : ''}`}><i /> TMDB {apiStatus?.movies ? 'key configured' : 'API key needed'}</span><span className="source-connection pending"><i /> Other social networks need their own approved API access</span></div>
      {(!apiStatus?.youtube || !apiStatus?.news || !apiStatus?.products || !apiStatus?.movies) && <div className="youtube-setup-note live-setup-note"><CirclePlay size={18} /><div><strong>Connect your real data sources</strong><p>Add <code>YOUTUBE_API_KEY</code>, <code>GNEWS_API_KEY</code>, <code>SERPAPI_API_KEY</code>, and <code>TMDB_API_KEY</code> to the server <code>.env</code> file. Keys stay on the server. X, TikTok, and other networks require separate developer access and account authorization; they are not represented with sample numbers here.</p></div></div>}
      {sourceErrors.length > 0 && <div className="youtube-error" role="alert">{[...new Set(sourceErrors.map((message) => message.toLowerCase().includes('comment') && message.toLowerCase().includes('unavailable') ? 'Some matching videos do not have public comments enabled; available videos were still analyzed.' : message))].join(' · ')}</div>}

      {!submittedQuery && <section className="live-empty-state panel"><Activity size={26} /><h2>No live search loaded yet</h2><p>Enter a brand or topic above. Metrics and sentiment will be calculated only from real API results.</p></section>}
      {loading && <div className="topic-search-loading"><span className="loader-dot" /> Fetching current search results, video statistics, comments, and articles…</div>}
      {submittedQuery && !loading && <>
        <div className="live-results-heading"><div><h2>Current results for “{submittedQuery}”</h2><p>Real provider data · returned videos, a bounded public-comment sample, and current articles</p></div><button className="filter-button" onClick={() => void fetchLiveData(submittedQuery)}><Activity size={14} /> Refresh now</button></div>
        <section className="metrics-grid live-metrics-grid">
          <article className="metric-card"><div className="metric-top"><span>Videos found</span><span className="metric-icon purple"><Video size={17} /></span></div><div className="metric-value">{videos.length}</div><div className="metric-footer"><span>Live YouTube search results</span></div></article>
          <article className="metric-card"><div className="metric-top"><span>Views · results total</span><span className="metric-icon blue"><TrendingUp size={17} /></span></div><div className="metric-value">{formatNumber(String(totals.views))}</div><div className="metric-footer"><span>Sum across returned videos</span></div></article>
          <article className="metric-card"><div className="metric-top"><span>Comments sampled</span><span className="metric-icon mint"><MessageCircle size={17} /></span></div><div className="metric-value">{comments.length}</div><div className="metric-footer"><span>Up to 100 top-level comments per first 3 videos</span></div></article>
          <article className="metric-card"><div className="metric-top"><span>News articles</span><span className="metric-icon rose"><Newspaper size={17} /></span></div><div className="metric-value">{articles.length}</div><div className="metric-footer"><span>Latest matching articles</span></div></article>
        </section>

        {comments.length > 0 && <section className="live-sentiment-panel panel"><div className="youtube-section-heading"><div><h2>Sentiment in sampled YouTube comments</h2><p>Automated English lexicon estimate · {comments.length} real public comments sampled across top results</p></div><span className="sentiment-method-pill">Sample, not all comments</span></div><div className="sentiment-summary-grid"><div className="sentiment-summary-card positive-summary"><span>Positive</span><strong>{sentimentCounts.positive}</strong><small>{(sentimentCounts.positive / comments.length * 100).toFixed(1)}% of sample</small></div><div className="sentiment-summary-card neutral-summary"><span>Neutral</span><strong>{sentimentCounts.neutral}</strong><small>{(sentimentCounts.neutral / comments.length * 100).toFixed(1)}% of sample</small></div><div className="sentiment-summary-card negative-summary"><span>Negative</span><strong>{sentimentCounts.negative}</strong><small>{(sentimentCounts.negative / comments.length * 100).toFixed(1)}% of sample</small></div></div></section>}

        <section className="topic-results panel"><div className="youtube-section-heading"><div><h2>Live YouTube results</h2><p>Sorted by view count · channel names and counts from YouTube API</p></div><span className="api-live-indicator"><span /> YouTube API</span></div>{videos.length ? <div className="youtube-video-grid">{videos.map((video, index) => <a className="youtube-video-card" href={`https://www.youtube.com/watch?v=${video.id}`} target="_blank" rel="noreferrer" key={video.id}><div className="youtube-thumb"><img src={video.thumbnail} alt="" loading="lazy" /><span className="video-rank">#{index + 1}</span><span className="video-play"><Play size={17} fill="currentColor" /></span></div><div className="creator-avatar">{video.channelTitle.slice(0, 1).toUpperCase()}</div><div className="youtube-video-info"><h3>{video.title}</h3><span>{video.channelTitle}</span><small>{formatViewCount(video.viewCount)} <i>·</i> {new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(new Date(video.publishedAt))}</small></div><ExternalLink className="video-external" size={14} /></a>)}</div> : <div className="youtube-empty"><Video size={24} /><p>No YouTube results returned for this search.</p></div>}</section>

        <section className="topic-results panel"><div className="youtube-section-heading"><div><h2>Current news coverage</h2><p>Live articles matched to the same search</p></div><span className="api-live-indicator"><span /> GNews</span></div>{articles.length ? <div className="news-results-grid">{articles.slice(0, 4).map((article) => <a className="news-result-card" href={article.url} target="_blank" rel="noreferrer" key={article.url}><div className="news-result-image">{article.image ? <img src={article.image} alt="" loading="lazy" /> : <Newspaper size={23} />}</div><div className="news-result-copy"><span className="news-source">{article.source.name} · {new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(new Date(article.publishedAt))}</span><h3>{article.title}</h3><p>{article.description || 'Open the article for the full story.'}</p><span className="news-read-link">Read story <ExternalLink size={12} /></span></div></a>)}</div> : <div className="youtube-empty"><Newspaper size={24} /><p>No news articles returned for this query.</p></div>}</section>

        <p className="live-data-disclaimer">Metrics above are computed from the current API response, not historical analytics. Sentiment uses only the displayed sample of up to 100 top-level comments per first 3 matching videos. Other social networks are not included until their official APIs and account permissions are configured.</p>
      </>}
      {updatedAt && <footer className="dashboard-footer"><span>Live data · no synthetic metrics</span><span><span className="sync-dot" /> Last updated {new Date(updatedAt).toLocaleTimeString()}</span></footer>}
    </div>
  )
}

function authErrorMessage(error: unknown) {
  if (!(error instanceof Error)) return 'Sign-in failed. Please try again.'
  const code = 'code' in error ? String(error.code) : ''
  const messages: Record<string, string> = {
    'auth/email-already-in-use': 'There is already an account with this email. Try signing in instead.',
    'auth/invalid-email': 'Enter a valid email address.',
    'auth/invalid-credential': 'That email and password combination was not recognized.',
    'auth/weak-password': 'Choose a password with at least 6 characters.',
    'auth/popup-closed-by-user': 'The Google sign-in window was closed before finishing.',
    'auth/popup-blocked': 'Your browser blocked the Google sign-in window. Allow popups and try again.',
    'auth/operation-not-allowed': 'This sign-in method is not enabled in Firebase Authentication yet.',
    'auth/network-request-failed': 'Network error. Check your connection and try again.',
  }
  if (code.includes('api-key-not-valid') || error.message.toLowerCase().includes('api-key-not-valid')) {
    return 'Firebase rejected the Web API key. Copy the apiKey from Firebase Project settings → Your apps → Web app → SDK setup and configuration, place it in VITE_FIREBASE_API_KEY, and restart the app.'
  }
  return messages[code] ?? error.message
}

function LoginPage({ onGuest }: { onGuest: () => Promise<void> }) {
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const runAuth = async (action: () => Promise<unknown>) => {
    setError('')
    setLoading(true )
    try {
      await action()
    } catch (caught) {
      setError(authErrorMessage(caught))
    } finally {
      setLoading(false)
    }
  }

  const submitCredentials = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (mode === 'signup' && username.trim().length < 2) {
      setError('Choose a username with at least 2 characters.')
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }
    void runAuth(() => mode === 'signup'
      ? createEmailAccount(email, password, username)
      : signInWithEmail(email, password))
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-label={mode === 'signup' ? 'Create account' : 'Sign in'}>
        <div className="auth-form-side">
          <a className="auth-brand" href="#login" aria-label="Sentra home"><span className="brand-mark"><Activity size={19} strokeWidth={2.8} /></span><span>sentra</span></a>
          <div className="auth-welcome"><h1>{mode === 'signup' ? 'Create account' : 'Check in to Sentra'}</h1><p>{mode === 'signup' ? 'Set up your social listening workspace.' : 'Sign in to your account to continue.'}</p></div>
          <form className="auth-form" onSubmit={submitCredentials}>
            {mode === 'signup' && <label className="auth-field"><span>Full name</span><div className="auth-input-wrap"><UserRound size={16} /><input autoComplete="name" value={username} onChange={(event) => setUsername(event.target.value)} placeholder="Alex Morgan" required minLength={2} /></div></label>}
            <label className="auth-field"><span>Email address</span><div className="auth-input-wrap"><Mail size={16} /><input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required /></div></label>
            <label className="auth-field"><span>Password</span><div className="auth-input-wrap"><LockKeyhole size={16} /><input type={showPassword ? 'text' : 'password'} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 6 characters" minLength={6} required /><button className="password-visibility" type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={15} /> : <Eye size={15} />}</button></div></label>
            {error && <div className="auth-error" role="alert">{error}</div>}
            {!firebaseConfigured && <div className="auth-config-note">Email and Google sign-in need Firebase setup. Guest mode is available now.</div>}
            <button className="auth-submit-button" type="submit" disabled={!firebaseConfigured || loading}>{loading ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Sign in'} <ArrowRight size={15} /></button>
          </form>
          <div className="auth-divider"><span /><small>OR</small><span /></div>
          <button className="google-auth-button" onClick={() => void runAuth(signInWithGoogle)} disabled={!firebaseConfigured || loading}><span className="google-mark" aria-hidden="true">G</span><span>Continue with Google</span></button>
          <button className="guest-auth-button" onClick={() => void runAuth(onGuest)} disabled={loading}><span>Continue as guest</span><ArrowRight size={15} /></button>
          <p className="auth-switch">{mode === 'signup' ? 'Already have an account?' : 'New to Sentra?'} <button onClick={() => { setMode(mode === 'signup' ? 'login' : 'signup'); setError('') }}>{mode === 'signup' ? 'Sign in' : 'Create account'}</button></p>
        </div>
        <aside className="auth-visual" aria-label="Social media team workspace"><img src="https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1200&q=88" alt="Team collaborating around a laptop" /><div className="auth-visual-overlay"><span>SENTRA</span><h2>Your social world,<br />in sync.</h2></div></aside>
      </section>
    </main>
  )
}

function App() {
  const [activeNav, setActiveNav] = useState('Overview')
  const [menuOpen, setMenuOpen] = useState(false)
  const [authUser, setAuthUser] = useState<User | null>(null)
  const [authReady, setAuthReady] = useState(!firebaseConfigured)
  const [localGuest, setLocalGuest] = useState(() => !firebaseConfigured && typeof window !== 'undefined' && localStorage.getItem('pulseboard.localGuest') === 'true')
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)

  useEffect(() => {
    if (!firebaseAuth) return
    return onAuthStateChanged(firebaseAuth, (user) => {
      setAuthUser(user)
      setAuthReady(true)
    })
  }, [])

  const enterAsGuest = async () => {
    if (firebaseConfigured) {
      await signInAsGuest()
      return
    }
    localStorage.setItem('pulseboard.localGuest', 'true')
    setLocalGuest(true)
  }

  const handleSignOut = async () => {
    setProfileMenuOpen(false)
    setMenuOpen(false)
    setActiveNav('Overview')
    if (authUser) {
      await signOutUser()
      return
    }
    localStorage.removeItem('pulseboard.localGuest')
    setLocalGuest(false)
  }

  if (!authReady) return <main className="auth-loading"><span className="loader-dot" /> Checking your session…</main>
  if (!authUser && !localGuest) return <LoginPage onGuest={enterAsGuest} />

  const profileName = authUser?.displayName || authUser?.email?.split('@')[0] || 'Guest session'

  return (
    <div className={`app-shell theme-light`}>
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <a className="brand" href="#overview" aria-label="Sentra home">
          <span className="brand-mark"><Activity size={19} strokeWidth={2.8} /></span>
          <span>sentra</span>
        </a>

        <div className="nav-group">
          <span className="nav-label">ANALYTICS</span>
          <button className={`nav-item ${activeNav === 'Overview' ? 'active' : ''}`} onClick={() => { setActiveNav('Overview'); setMenuOpen(false) }}><LayoutDashboard size={17} /> Overview</button>
          <button className={`nav-item ${activeNav === 'Insights' ? 'active' : ''}`} onClick={() => { setActiveNav('Insights'); setMenuOpen(false) }}><Sparkles size={17} /> AI insights <span className="new-tag">NEW</span></button>
        </div>

        <div className="nav-group channels-group">
          <div className="nav-label-row"><span className="nav-label">CHANNELS</span><button aria-label="Add channel" className="plus-button">+</button></div>
          <button className={`nav-item ${activeNav === 'Memes' ? 'active' : ''}`} onClick={() => { setActiveNav('Memes'); setMenuOpen(false) }}><span className="channel-icon memes" style={{ color: '#8A6415', background: '#FFF1BF', border: '1px solid #E7C96B' }}><Laugh size={14} style={{ color: '#8A6415', stroke: '#8A6415' }} /></span> Memes</button>
          <button className={`nav-item ${activeNav === 'YouTube' ? 'active' : ''}`} onClick={() => { setActiveNav('YouTube'); setMenuOpen(false) }}><span className="channel-icon youtube" style={{ color: '#B91C1C', background: '#FEE2E2', border: '1px solid #F3B6B6' }}><CirclePlay size={15} style={{ color: '#B91C1C', stroke: '#B91C1C' }} /></span> YouTube</button>
          <button className={`nav-item ${activeNav === 'News' ? 'active' : ''}`} onClick={() => { setActiveNav('News'); setMenuOpen(false) }}><span className="channel-icon news" style={{ color: '#1D4ED8', background: '#DBEAFE', border: '1px solid #A9C7F7' }}><Newspaper size={14} style={{ color: '#1D4ED8', stroke: '#1D4ED8' }} /></span> News</button>
          <button className={`nav-item ${activeNav === 'Product' ? 'active' : ''}`} onClick={() => { setActiveNav('Product'); setMenuOpen(false) }}><span className="channel-icon product" style={{ color: '#6D28D9', background: '#EDE9FE', border: '1px solid #C4B5FD' }}><Package size={14} style={{ color: '#6D28D9', stroke: '#6D28D9' }} /></span> Product</button>
          <button className={`nav-item ${activeNav === 'Movies' ? 'active' : ''}`} onClick={() => { setActiveNav('Movies'); setMenuOpen(false) }}><span className="channel-icon movies" style={{ color: '#166534', background: '#DCFCE7', border: '1px solid #A7DDB9' }}><Clapperboard size={14} style={{ color: '#166534', stroke: '#166534' }} /></span> Movies</button>
        </div>

        <div className="sidebar-bottom">
          <button className="nav-item"><CircleHelp size={17} /> Help center</button>
          <div className="profile-row">
            <div className="profile-avatar"><UserRound size={15} /></div>
            <div className="profile-copy">
              <strong>{profileName}</strong>
            </div>
            <button className="profile-toggle" onClick={(event) => { event.stopPropagation(); setProfileMenuOpen((open) => !open) }} aria-label="Toggle profile menu">
              <ChevronDown size={14} />
            </button>
            {profileMenuOpen && <div className="profile-menu">
              <button className="profile-menu-item" onClick={() => { window.alert('Sentra helps you monitor live social, news, product, movie, and meme activity.'); setProfileMenuOpen(false) }}><CircleHelp size={14} /> About</button>
              <button className="profile-menu-item" onClick={() => { setActiveNav('Overview'); setProfileMenuOpen(false); window.setTimeout(() => document.querySelector<HTMLInputElement>('[aria-label="Brand or topic to track"]')?.focus(), 0) }}><Search size={14} /> Search history</button>
              <button className="profile-menu-item profile-menu-danger" onClick={() => { setProfileMenuOpen(false); void handleSignOut() }}><LogOut size={14} /> Logout</button>
            </div>}
          </div>
        </div>
      </aside>

      <main className="main-area" id="overview">
        <header className="topbar">
          <div className="breadcrumb"><span>Workspace</span><ChevronRight size={14} /><strong>{activeNav}</strong></div>
          <div className="top-actions">
            <div className="top-profile">
              <button className="top-avatar" onClick={() => setProfileMenuOpen((open) => !open)} aria-label={`Open profile menu for ${profileName}`}>
                <UserRound size={15} />
              </button>
              {profileMenuOpen && <div className="top-profile-menu">
                <button className="profile-menu-item" onClick={() => { window.alert('Sentra helps you monitor live social, news, product, movie, and meme activity.'); setProfileMenuOpen(false) }}><CircleHelp size={14} /> About</button>
                <button className="profile-menu-item" onClick={() => { setActiveNav('Overview'); setProfileMenuOpen(false); window.setTimeout(() => document.querySelector<HTMLInputElement>('[aria-label="Brand or topic to track"]')?.focus(), 0) }}><Search size={14} /> Search history</button>
                <button className="profile-menu-item profile-menu-danger" onClick={() => { setProfileMenuOpen(false); void handleSignOut() }}><LogOut size={14} /> Logout</button>
              </div>}
            </div>
            <button className="signout-button" onClick={() => void handleSignOut()}><LogOut size={14} /> Sign out</button>
          </div>
        </header>

        <div className="dashboard-content">
          {activeNav === 'Insights' ? <AIInsightsDashboard /> : activeNav === 'YouTube' ? <YouTubeDashboard /> : activeNav === 'News' || activeNav === 'Product' || activeNav === 'Movies' || activeNav === 'Memes' ? <TopicSearchDashboard key={activeNav} type={activeNav} /> : <LiveOverviewDashboard />}
        </div>
      </main>
      <button className="mobile-sidebar-toggle" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={19} /> : <Gauge size={19} />}</button>
    </div>
  )
}

export default App
