import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ChevronRight, ArrowLeft, ShoppingCart } from 'lucide-react'
import { useCart } from '../context/CartContext'
import ProductCard from '../components/shop/ProductCard'
import Button from '../components/ui/Button'
import ScrollReveal from '../components/ui/ScrollReveal'
import Confetti from '../components/ui/Confetti'
import { fetchProductByHandle, fetchProducts } from '../lib/shopify'
import { formatPrice } from '../lib/format'

const DOG_PHOTOS = [
  { src: '/images/dog-bloodhound-vest.jpg', alt: 'Bloodhound wearing the cooling vest' },
  { src: '/images/dog-fluffy-vest.jpg', alt: 'Fluffy dog wearing the cooling vest' },
  { src: '/images/dog-poodle-vest.jpg', alt: 'Poodle wearing the cooling vest' },
]

const EXTRA_PHOTOS = {
  'cooling-clothes': [
    { src: '/images/vest-cooling-harness.webp', alt: 'Cooling dog vest' },
    ...DOG_PHOTOS,
  ],
}

const MEASURE_STEPS = [
  { title: 'Neck', text: 'Measure around the base of your dog\'s neck, where a collar sits. You should be able to slip two fingers underneath.' },
  { title: 'Chest', text: 'Measure around the widest part of the chest, just behind the front legs. Use this for vests and harnesses.' },
  { title: 'Back length', text: 'Measure from the base of the neck to the base of the tail along the spine. Use this for vests, sweaters and raincoats.' },
  { title: 'Bed length', text: 'With your dog lying stretched out, measure from the tip of the nose to the base of the tail. Choose a bed that is longer than this so they can settle comfortably.' },
]

const SIZE_CHARTS = {
  'cooling-clothes': {
    headers: ['Size', 'Weight', 'Chest', 'Back Length', 'Example Breeds'],
    rows: [
      ['S', '9–20 lbs', '15–20 in', '11–14 in', 'Bichon Frise, Shih Tzu, Miniature Schnauzer, Jack Russell Terrier'],
      ['M', '20–40 lbs', '20–26 in', '14–19 in', 'Shiba Inu, Corgi, Beagle, French Bulldog, Cocker Spaniel'],
      ['L', '40–66 lbs', '26–31.5 in', '19–24 in', 'Border Collie, Australian Shepherd, Husky, Standard Poodle'],
      ['XL', '66–99 lbs', '31.5–37.5 in', '24–29.5 in', 'Golden Retriever, Labrador Retriever, German Shepherd, Rottweiler'],
    ],
  },
}

function SizeGuide({ handle }) {
  const chart = SIZE_CHARTS[handle]
  return (
    <div className="mt-4 rounded-2xl bg-white border border-sand p-6">
      <h2 className="font-serif text-lg font-semibold text-charcoal mb-4">Find your dog&apos;s fit</h2>
      {chart && (
        <div className="overflow-x-auto mb-8">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-sand text-charcoal">
                {chart.headers.map((h) => (
                  <th key={h} className="py-2 pr-4 font-medium whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {chart.rows.map((row) => (
                <tr key={row[0]} className="border-b border-sand/60 text-charcoal/60">
                  {row.map((cell, i) => (
                    <td key={i} className="py-2 pr-4 align-top">{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <h3 className="font-serif text-base font-semibold text-charcoal mb-4">How to measure</h3>
      <ul className="space-y-4">
        {MEASURE_STEPS.map((step) => (
          <li key={step.title}>
            <p className="text-sm font-medium text-charcoal mb-1">{step.title}</p>
            <p className="text-sm text-charcoal/50 leading-relaxed">{step.text}</p>
          </li>
        ))}
      </ul>
      <p className="text-sm text-charcoal/50 leading-relaxed mt-4">
        Measure over the fur with a soft tape, keeping it snug without pressing the coat down. If your dog falls between two sizes, choose the larger one.
      </p>
    </div>
  )
}

function defaultSelection(product) {
  return Object.fromEntries(product.options.map((o) => [o.name, o.values[0]]))
}

function findVariant(product, selected) {
  return product.variants.find((v) =>
    v.selectedOptions.every((o) => o.name === 'Title' || selected[o.name] === o.value)
  )
}

export default function ProductPage() {
  const { id: handle } = useParams()
  const { addItem } = useCart()

  const [product, setProduct] = useState(null)
  const [status, setStatus] = useState('loading')
  const [selected, setSelected] = useState({})
  const [related, setRelated] = useState([])
  const [adding, setAdding] = useState(false)
  const [addedToCart, setAddedToCart] = useState(false)
  const [showConfetti, setShowConfetti] = useState(false)
  const [error, setError] = useState(null)
  const [activeImage, setActiveImage] = useState(0)
  const [showSizeGuide, setShowSizeGuide] = useState(false)

  useEffect(() => {
    let active = true
    setStatus('loading')
    setProduct(null)
    fetchProductByHandle(handle)
      .then((p) => {
        if (!active) return
        if (!p) return setStatus('notfound')
        setProduct(p)
        setSelected(defaultSelection(p))
        setStatus('ready')
      })
      .catch((e) => {
        console.error('Shopify product error:', e)
        if (active) setStatus('error')
      })
    fetchProducts()
      .then((list) => {
        if (active) setRelated(list.filter((p) => p.handle !== handle).slice(0, 4))
      })
      .catch(() => {})
    return () => { active = false }
  }, [handle])

  if (status === 'loading') {
    return <div className="min-h-screen pt-28 bg-cream" />
  }

  if (status !== 'ready') {
    return (
      <div className="min-h-screen pt-28 flex items-center justify-center bg-cream">
        <div className="text-center">
          <h1 className="font-serif text-3xl text-charcoal mb-4">
            {status === 'error' ? 'Product could not be loaded' : 'Product Not Found'}
          </h1>
          <Link to="/shop" className="text-terracotta underline">Back to Shop</Link>
        </div>
      </div>
    )
  }

  const variant = findVariant(product, selected)
  const canAdd = Boolean(variant?.available) && !adding
  const gallery = [
    ...(EXTRA_PHOTOS[handle] ?? []),
    ...product.images.map((src, i) => ({ src, alt: `${product.name} ${i + 1}` })),
  ]

  const handleAddToCart = async () => {
    if (!canAdd) return
    setAdding(true)
    setError(null)
    try {
      await addItem(variant.id, 1)
      setAddedToCart(true)
      setShowConfetti(true)
      setTimeout(() => setAddedToCart(false), 2000)
    } catch (e) {
      console.error('Add to cart failed:', e)
      setError(e.message)
    } finally {
      setAdding(false)
    }
  }

  return (
    <main className="min-h-screen pt-20 lg:pt-28 pb-16 bg-cream">
      <Confetti active={showConfetti} />

      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <nav className="flex items-center gap-2 text-sm text-charcoal/30 mb-8">
          <Link to="/" className="hover:text-terracotta transition-colors cursor-pointer">Home</Link>
          <ChevronRight size={14} />
          <Link to="/shop" className="hover:text-terracotta transition-colors cursor-pointer">Shop</Link>
          <ChevronRight size={14} />
          <span className="text-charcoal/60">{product.name}</span>
        </nav>

        <Link to="/shop" className="inline-flex items-center gap-2 text-sm text-charcoal/50 hover:text-terracotta mb-8 transition-colors cursor-pointer">
          <ArrowLeft size={16} /> Back to Shop
        </Link>

        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16">
          <ScrollReveal>
            <img
              src={gallery[activeImage].src}
              alt={gallery[activeImage].alt}
              className="w-full h-[400px] lg:h-[500px] rounded-3xl object-contain bg-white"
            />
            <div className="flex flex-wrap gap-3 mt-4">
              {gallery.map((photo, i) => (
                <button
                  key={photo.src}
                  type="button"
                  onClick={() => setActiveImage(i)}
                  className={`w-16 h-16 rounded-xl overflow-hidden bg-sand/30 border-2 transition-colors cursor-pointer ${
                    i === activeImage ? 'border-terracotta' : 'border-transparent hover:border-terracotta/50'
                  }`}
                >
                  <img src={photo.src} alt={photo.alt} loading="lazy" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </ScrollReveal>

          <ScrollReveal direction="left">
            <div>
              <h1 className="font-serif text-3xl lg:text-4xl xl:text-5xl font-semibold text-charcoal mb-6">
                {product.name}
              </h1>
              <p className="text-2xl font-serif font-semibold text-charcoal mb-6">
                {variant ? formatPrice(variant.price, product.currency) : formatPrice(product.price, product.currency)}
              </p>
              {product.description && (
                <p className="text-charcoal/50 leading-relaxed mb-8 whitespace-pre-line">{product.description}</p>
              )}

              {product.options.map((option) => (
                <div key={option.name} className="mb-8">
                  <span className="text-sm font-medium text-charcoal mb-3 block">
                    {option.name}: <span className="text-charcoal/40 font-normal">{selected[option.name]}</span>
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {option.values.map((value) => (
                      <button
                        key={value}
                        onClick={() => setSelected((s) => ({ ...s, [option.name]: value }))}
                        className={`px-4 py-2 rounded-full text-sm font-medium border transition-all cursor-pointer ${
                          selected[option.name] === value
                            ? 'bg-charcoal text-cream border-charcoal'
                            : 'bg-white text-charcoal border-sand hover:border-charcoal'
                        }`}
                      >
                        {value}
                      </button>
                    ))}
                  </div>
                </div>
              ))}

              {product.options.some((o) => /size|尺寸/i.test(o.name) && o.values.length > 1) && (
                <div className="mb-8">
                  <button
                    type="button"
                    onClick={() => setShowSizeGuide((v) => !v)}
                    className="text-sm font-medium text-terracotta underline underline-offset-4 cursor-pointer"
                  >
                    {showSizeGuide ? 'Hide size guide' : 'Size guide'}
                  </button>
                  {showSizeGuide && <SizeGuide handle={handle} />}
                </div>
              )}

              {!variant && (
                <p className="text-sm text-charcoal/50 mb-6">This combination is not available.</p>
              )}
              {variant && !variant.available && (
                <p className="text-sm text-charcoal/50 mb-6">This option is sold out.</p>
              )}

              <div className="flex gap-3 mb-4">
                <Button
                  variant="terracotta"
                  size="lg"
                  onClick={handleAddToCart}
                  disabled={!canAdd}
                  className="flex-1"
                >
                  <ShoppingCart size={18} />
                  {addedToCart ? 'Added!' : adding ? 'Adding...' : 'Add to Cart'}
                </Button>
              </div>
              {error && <p className="text-sm text-red-500 mb-6">{error}</p>}
            </div>
          </ScrollReveal>
        </div>

        {related.length > 0 && (
          <section className="mt-24 lg:mt-32">
            <h2 className="font-serif text-2xl lg:text-3xl font-semibold text-charcoal mb-8">You May Also Like</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  )
}
