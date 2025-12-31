const State = {
  route: { name: "home", params: {} },
  cart: [],
  compare: new Set(),
  search: { q: "", scope: "All" },
  checkout: { recipient: null },
  orders: []
}
const el = sel => document.querySelector(sel)
const formatZMW = n => "ZMW " + Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const formatCompactZMW = n => {
  if (n >= 1000) return "ZMW " + (n / 1000).toFixed(1) + "k"
  return formatZMW(n)
}
const formatLongDate = d => {
  const wd = d.toLocaleDateString("en-US", { weekday: "long" })
  const day = d.getDate()
  const month = d.toLocaleDateString("en-US", { month: "long" })
  const year = d.getFullYear()
  return `Today is ${wd}, ${day} ${month} ${year}`
}
const GeoData = {
  countries: [
    { id: "ZM", name: "Zambia", regions: ["Lusaka","Copperbelt","Southern","Northern","Eastern","Western","Luapula","Muchinga","Central","North-Western"] },
    { id: "ZW", name: "Zimbabwe", regions: ["Harare","Bulawayo","Midlands","Manicaland","Mashonaland East","Mashonaland West","Mashonaland Central","Masvingo","Matabeleland North","Matabeleland South"] },
    { id: "ZA", name: "South Africa", regions: ["Gauteng","Western Cape","KwaZulu-Natal","Eastern Cape","Limpopo","Mpumalanga","North West","Free State","Northern Cape"] }
  ]
}
const AddressHints = [
  "Kabulonga, Lusaka","Mass Media, Lusaka","Kamwala South, Lusaka","Longacres, Lusaka","Woodlands, Lusaka","Ibex Hill, Lusaka","Roma, Lusaka","Chilenje, Lusaka","Avondale, Lusaka","Matero, Lusaka",
  "Kitwe CBD, Copperbelt","Ndola Town Centre, Copperbelt","Chingola, Copperbelt","Livingstone Town Centre, Southern","Choma, Southern","Kasama, Northern","Chipata, Eastern","Mansa, Luapula","Solwezi, North-Western","Mongu, Western"
]
const validatePhoneZMW = (v) => /^\+?260?0?\d{9}$/.test(v.replace(/\s+/g,""))
const validateName = (v) => /^[A-Za-z\s\-]{2,}$/.test(v)
function navigate(hash) {
  location.hash = hash
}
function parseRoute() {
  const h = location.hash.replace(/^#/, "")
  if (!h || h === "/" || h === "/home") return { name: "home", params: {} }
  const parts = h.split("/").filter(Boolean)
  if (parts[0] === "category") return { name: "category", params: { id: parts[1] || "" } }
  if (parts[0] === "search") return { name: "search", params: { q: decodeURIComponent(parts[1] || "") } }
  if (parts[0] === "food") {
    if (parts[1] === "vendor" && parts[2]) return { name: "foodVendor", params: { id: parts[2] } }
    return { name: "food", params: {} }
  }
  if (parts[0] === "product") return { name: "product", params: { id: parts[1] || "" } }
  if (parts[0] === "checkout") return { name: "checkout", params: {} }
  if (parts[0] === "orders") return { name: "orders", params: {} }
  if (parts[0] === "help") return { name: "help", params: {} }
  return { name: "home", params: {} }
}
function mount() {
  renderHeader()
  renderRibbon()
  renderRoute()
  renderFooter()
}
function renderHeader() {
  const header = el("#header")
  header.innerHTML = ""
  const wrap = document.createElement("div")
  wrap.className = "header-inner"
  const logo = document.createElement("div")
  logo.className = "logo"
  const mark = document.createElement("div")
  mark.className = "logo-mark"
  const logotxt = document.createElement("div")
  logotxt.textContent = "itsShowing / ile langa"
  logo.appendChild(mark)
  logo.appendChild(logotxt)
  const search = document.createElement("div")
  search.className = "search"
  const scope = document.createElement("select")
  scope.innerHTML = ["All"].concat(Catalog.categories.map(c => c.name)).map(s => `<option>${s}</option>`).join("")
  scope.value = State.search.scope
  const input = document.createElement("input")
  input.type = "search"
  input.placeholder = "Search products"
  input.value = State.search.q
  const submit = document.createElement("button")
  submit.textContent = "Search"
  const doSearch = () => {
    State.search.q = input.value
    State.search.scope = scope.value
    const id = Catalog.categories.find(c => c.name === scope.value)?.id
    if (State.search.q.trim()) {
      navigate(`/search/${encodeURIComponent(State.search.q.trim())}`)
    } else if (id) {
      navigate(`/category/${id}`)
    } else {
      navigate("/home")
    }
  }
  submit.addEventListener("click", doSearch)
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") doSearch() })
  search.appendChild(scope)
  search.appendChild(input)
  search.appendChild(submit)
  const actions = document.createElement("div")
  actions.className = "actions"
  const orders = document.createElement("div")
  orders.className = "action"
  orders.textContent = "Orders"
  orders.addEventListener("click", () => navigate("/orders"))
  const cart = document.createElement("div")
  cart.className = "action"
  cart.textContent = "Cart"
  cart.addEventListener("click", () => navigate("/checkout"))
  actions.append(orders, cart)
  wrap.append(logo, search, actions)
  header.appendChild(wrap)
}
function renderRibbon() {
  const nav = el("#category-ribbon")
  nav.innerHTML = ""
  const inner = document.createElement("div")
  inner.className = "ribbon-inner"
  Catalog.categories.forEach(c => {
    const item = document.createElement("button")
    item.className = "ribbon-item"
    if (State.route.name === "category" && State.route.params.id === c.id) item.classList.add("active")
    item.textContent = c.name
    item.addEventListener("click", () => {
      if (c.id === "food") navigate(`/food`)
      else navigate(`/category/${c.id}`)
    })
    inner.appendChild(item)
  })
  nav.appendChild(inner)
}
function renderHero() {
  const hero = el("#hero")
  hero.innerHTML = ""
  const carousel = document.createElement("div")
  carousel.className = "hero-carousel"
  const slide = document.createElement("div")
  slide.className = "hero-slide"
  let idx = 0
  function setSlide() {
    const p = Catalog.promos[idx % Catalog.promos.length]
    slide.innerHTML = `
      <div>
        <div class="hero-title">${p.title}</div>
        <div class="hero-sub">${p.sub}</div>
        <div class="hero-cta">
          <button class="btn primary">${p.cta}</button>
          <button class="btn">Learn more</button>
        </div>
      </div>
      <div class="hero-image"><img src="${p.heroUrl}" alt="${p.title}"></div>
    `
  }
  setSlide()
  setInterval(() => { idx++; setSlide() }, 5000)
  carousel.appendChild(slide)
  hero.appendChild(carousel)
}
function renderHome() {
  renderHero()
  const main = el("#main")
  main.innerHTML = ""
  const grid = document.createElement("div")
  grid.className = "grid"
  const filters = document.createElement("aside")
  filters.className = "filters"
  filters.innerHTML = `
    <div class="filter-group">
      <div class="filter-title">Price</div>
      <input type="number" id="minPrice" placeholder="Min ZMW" />
      <input type="number" id="maxPrice" placeholder="Max ZMW" />
    </div>
    <div class="filter-group">
      <div class="filter-title">Rating</div>
      <input type="range" id="minRating" min="0" max="5" step="0.5" value="0" />
      <div id="minRatingVal">0</div>
    </div>
  `
  const productsWrap = document.createElement("section")
  productsWrap.className = "products"
  Catalog.products.slice(0, 12).forEach(p => productsWrap.appendChild(ProductCard(p)))
  grid.append(filters, productsWrap)
  main.appendChild(grid)
  const ratingSlider = filters.querySelector("#minRating")
  const ratingVal = filters.querySelector("#minRatingVal")
  ratingSlider.addEventListener("input", () => {
    ratingVal.textContent = ratingSlider.value
    const minR = parseFloat(ratingSlider.value)
    productsWrap.innerHTML = ""
    Catalog.products.filter(x => x.rating >= minR).forEach(p => productsWrap.appendChild(ProductCard(p)))
  })
  renderVisualSectionsHome()
}
function renderVisualSectionsHome() {
  const main = el("#main")
  const media = document.createElement("section"); media.className="media-section"
  const featGrid = document.createElement("div"); featGrid.className="feature-grid"
  Catalog.features.forEach(f=>{
    const card = document.createElement("div"); card.className="feature-card"
    const image = document.createElement("div"); image.className="image"
    const img = document.createElement("img"); img.src=f.imgUrl; img.alt=f.title; image.appendChild(img)
    const body = document.createElement("div"); body.className="body"
    const title = document.createElement("div"); title.textContent=f.title
    const sub = document.createElement("div"); sub.className="specs"; sub.textContent=f.sub
    body.append(title, sub)
    card.append(image, body)
    featGrid.appendChild(card)
  })
  const testGrid = document.createElement("div"); testGrid.className="testimonial-grid"
  Catalog.testimonials.forEach(t=>{
    const card = document.createElement("div"); card.className="testimonial-card"
    const image = document.createElement("div"); image.className="image"
    const img = document.createElement("img"); img.src=t.imgUrl; img.alt=t.name; image.appendChild(img)
    const body = document.createElement("div"); body.className="body"
    const quote = document.createElement("div"); quote.textContent = `"${t.quote}"`
    const name = document.createElement("div"); name.className="specs"; name.textContent = t.name
    body.append(quote, name)
    card.append(image, body)
    testGrid.appendChild(card)
  })
  const servGrid = document.createElement("div"); servGrid.className="service-grid"
  Catalog.services.forEach(s=>{
    const card = document.createElement("div"); card.className="service-card"
    const image = document.createElement("div"); image.className="image"
    const img = document.createElement("img"); img.src=s.imgUrl; img.alt=s.title; image.appendChild(img)
    const body = document.createElement("div"); body.className="body"
    const title = document.createElement("div"); title.textContent=s.title
    const sub = document.createElement("div"); sub.className="specs"; sub.textContent=s.sub
    body.append(title, sub)
    card.append(image, body)
    servGrid.appendChild(card)
  })
  media.append(featGrid, testGrid, servGrid)
  main.appendChild(media)
}
function renderSearch(q) {
  const main = el("#main")
  main.innerHTML = ""
  const header = document.createElement("div")
  header.style.padding = "20px"
  header.style.fontSize = "24px"
  header.style.fontWeight = "bold"
  header.textContent = `Search results for "${q}"`
  main.appendChild(header)

  const matches = Catalog.products.filter(p => {
    const s = q.toLowerCase()
    return (p.name || "").toLowerCase().includes(s) || 
           (p.brand || "").toLowerCase().includes(s) || 
           (p.sub || "").toLowerCase().includes(s) ||
           Object.values(p.specs || {}).some(v => String(v).toLowerCase().includes(s))
  })

  if (matches.length === 0) {
    const empty = document.createElement("div")
    empty.style.padding = "20px"
    empty.style.textAlign = "center"
    empty.style.color = "var(--text-dim)"
    empty.textContent = "No products found matching your search."
    main.appendChild(empty)
    return
  }

  const grid = document.createElement("div")
  grid.className = "grid"
  
  // Use a simple products wrap without side filters for search results for now, 
  // or reuse the grid structure if we want filters (but filters are category specific).
  // Let's just show a grid of products.
  const productsWrap = document.createElement("section")
  productsWrap.className = "products"
  productsWrap.style.gridColumn = "1 / -1" // Full width if we are using the grid class which expects filters
  
  matches.forEach(p => productsWrap.appendChild(ProductCard(p)))
  
  // To make it look nice, we might want to wrap it in the standard grid layout but without the sidebar
  // Actually .grid is display: grid; grid-template-columns: 240px 1fr;
  // If we want full width, we should define a different class or override.
  // Let's just use a simple grid for search results.
  grid.style.display = "block"
  grid.appendChild(productsWrap)
  
  main.appendChild(grid)
}
function renderCategory(id) {
  const c = Catalog.categories.find(x => x.id === id)
  const main = el("#main")
  main.innerHTML = ""
  const grid = document.createElement("div")
  grid.className = "grid"
  if (id === "clothing") {
    const tabs = document.createElement("div"); tabs.className = "clothing-tabs"
    ;["Men","Women","Boys","Girls"].forEach(name=>{
      const tab = document.createElement("button"); tab.className="clothing-tab"; tab.textContent = name
      if (State.route.params.sub === name) tab.classList.add("active")
      tab.addEventListener("click", ()=> {
        document.querySelectorAll(".clothing-tab").forEach(t=>t.classList.remove("active"))
        tab.classList.add("active")
        subSelect.value = name
        apply()
      })
      tabs.appendChild(tab)
    })
    main.appendChild(tabs)
  }
  const filters = document.createElement("aside")
  filters.className = "filters"
  const subSelect = document.createElement("select")
  subSelect.innerHTML = ["All"].concat(c.children).map(s => `<option>${s}</option>`).join("")
  const priceMin = document.createElement("input")
  priceMin.type = "number"; priceMin.placeholder = "Min ZMW"
  const priceMax = document.createElement("input")
  priceMax.type = "number"; priceMax.placeholder = "Max ZMW"
  const ratingMin = document.createElement("input")
  ratingMin.type = "range"; ratingMin.min="0"; ratingMin.max="5"; ratingMin.step="0.5"; ratingMin.value="0"
  const ratingVal = document.createElement("div"); ratingVal.className="specs"; ratingVal.textContent="Rating ≥ 0"
  const sort = document.createElement("select")
  sort.innerHTML = `<option>Relevance</option><option>Price Low→High</option><option>Price High→Low</option><option>Rating</option><option>Newest</option>`
  const baseGroup = document.createElement("div"); baseGroup.className="filter-group"
  baseGroup.append(subSelect, priceMin, priceMax, ratingMin, ratingVal, sort)
  filters.append(baseGroup)
  const FacetConfig = {
    pc: ["specs.cpu","specs.ram","specs.storage","specs.screen","specs.gpu","brand"],
    electronics: ["specs.type","specs.anc","brand"],
    clothing: ["specs.size","specs.material","specs.color","brand"],
    fragrance: ["specs.notes","specs.volume","brand"],
    food: ["brand","specs.servings","specs.delivery"],
    accessories: ["specs.material","specs.size","brand"]
  }
  const pathGet = (obj, path) => path.split(".").reduce((o,k)=> (o && o[k]!==undefined) ? o[k] : undefined, obj)
  const facetSelections = {}
  function makeFacet(path) {
    const group = document.createElement("div"); group.className="filter-group"
    const title = document.createElement("div"); title.className="filter-title"; title.textContent = path.split(".").slice(-1)[0].toUpperCase()
    const optsWrap = document.createElement("div")
    const values = Array.from(new Set(Catalog.products.filter(p=>p.category===id).map(p => pathGet(p, path)).filter(Boolean)))
    facetSelections[path] = new Set()
    values.forEach(v => {
      const label = document.createElement("label"); label.style.display="block"; label.style.fontSize="13px"
      const cb = document.createElement("input"); cb.type="checkbox"; cb.value=v
      cb.addEventListener("change", () => {
        if (cb.checked) facetSelections[path].add(v); else facetSelections[path].delete(v)
        apply()
      })
      label.append(cb, document.createTextNode(" "+String(v)))
      optsWrap.appendChild(label)
    })
    group.append(title, optsWrap)
    return group
  }
  (FacetConfig[id] || []).forEach(path => filters.appendChild(makeFacet(path)))
  const productsWrap = document.createElement("section")
  productsWrap.className = "products"
  function apply() {
    let list = Catalog.products.filter(p => p.category === id)
    const sub = subSelect.value
    if (sub && sub !== "All") list = list.filter(p => p.sub === sub)
    const min = priceMin.value ? parseFloat(priceMin.value) : -Infinity
    const max = priceMax.value ? parseFloat(priceMax.value) : Infinity
    list = list.filter(p => p.price >= min && p.price <= max)
    const minR = parseFloat(ratingMin.value || "0"); ratingVal.textContent = `Rating ≥ ${minR}`
    list = list.filter(p => p.rating >= minR)
    Object.entries(facetSelections).forEach(([path, set]) => {
      if (set.size > 0) {
        list = list.filter(p => set.has(pathGet(p, path)))
      }
    })
    const s = sort.value
    if (s === "Price Low→High") list.sort((a,b)=>a.price-b.price)
    if (s === "Price High→Low") list.sort((a,b)=>b.price-a.price)
    if (s === "Rating") list.sort((a,b)=>b.rating-a.rating)
    productsWrap.innerHTML = ""
    list.forEach(p => productsWrap.appendChild(ProductCard(p)))
  }
  subSelect.addEventListener("change", apply)
  priceMin.addEventListener("input", apply)
  priceMax.addEventListener("input", apply)
  ratingMin.addEventListener("input", apply)
  sort.addEventListener("change", apply)
  apply()
  grid.append(filters, productsWrap)
  main.appendChild(grid)
}
function ProductCard(p) {
  const card = document.createElement("div")
  card.className = "card"
  if (p.category === "pc" || p.category === "electronics") card.classList.add("tech")
  const media = document.createElement("div")
  media.className = "card-media"
  if (p.imgUrl) {
    const img = document.createElement("img")
    img.src = p.imgUrl
    img.alt = p.name
    img.style.maxWidth = "100%"; img.style.maxHeight = "100%"; img.style.objectFit = "cover"
    media.appendChild(img)
  } else {
    const fallback = document.createElement("div")
    fallback.textContent = (p.img || "IMAGE").toUpperCase()
    media.appendChild(fallback)
  }
  const body = document.createElement("div")
  body.className = "card-body"
  const title = document.createElement("div")
  title.textContent = p.name
  const brand = document.createElement("div")
  brand.textContent = p.brand + " • " + p.rating.toFixed(1)
  brand.className = "specs"
  const price = document.createElement("div")
  price.className = "price"
  price.textContent = formatZMW(p.price)
  const specBadges = document.createElement("div")
  specBadges.className = "spec-badges"
  if (p.category === "pc") {
    const chips = [
      p.specs.cpu && `CPU ${p.specs.cpu}`,
      p.specs.ram && `${p.specs.ram}`,
      p.specs.storage && `${p.specs.storage}`,
      p.specs.screen && `${p.specs.screen}`,
      p.specs.gpu && `${p.specs.gpu}`
    ].filter(Boolean)
    chips.slice(0,3).forEach(t=>{ const s=document.createElement("span"); s.className="spec-chip"; s.textContent=t; specBadges.appendChild(s) })
  } else if (p.category === "electronics") {
    const chips = [
      p.specs.type && `${p.specs.type}`,
      p.specs.anc && `ANC ${p.specs.anc}`,
      p.specs.battery && `${p.specs.battery}`
    ].filter(Boolean)
    chips.slice(0,3).forEach(t=>{ const s=document.createElement("span"); s.className="spec-chip"; s.textContent=t; specBadges.appendChild(s) })
  }
  const badge = document.createElement("div")
  badge.className = "badge " + (p.promo === "flash" ? "flash" : p.promo === "bundle" ? "bundle" : p.promo === "new" ? "new" : "clear")
  badge.textContent = p.promo === "flash" ? "Flash Sale" : p.promo === "bundle" ? "Bundle Deal" : p.promo === "new" ? "New Arrival" : "Clearance"
  const actions = document.createElement("div")
  actions.className = "card-actions"
  const quick = document.createElement("button")
  quick.className = "btn"
  quick.textContent = "Quick View"
  quick.addEventListener("click", () => openProductModal(p))
  
  const buy = document.createElement("button")
  buy.className = "btn primary"
  buy.textContent = "Buy Now"
  buy.addEventListener("click", (e) => {
    e.stopPropagation()
    State.cart.push(p)
    navigate("/checkout")
  })

  actions.append(quick, buy)
  body.append(title, brand, price, specBadges, badge, actions)
  card.append(media, body)
  return card
}
function openProductModal(p) {
  const root = el("#modal-root")
  root.innerHTML = ""
  const modal = document.createElement("div")
  modal.className = "modal open"
  modal.setAttribute("role", "dialog")
  modal.setAttribute("aria-modal", "true")
  const content = document.createElement("div")
  content.className = "modal-content"
  const head = document.createElement("div")
  head.className = "modal-head"
  const t = document.createElement("div")
  t.textContent = p.name
  const x = document.createElement("button")
  x.className = "close-x"
  x.textContent = "×"
  x.addEventListener("click", () => modal.remove())
  head.append(t, x)
  const left = document.createElement("div")
  const media = document.createElement("div"); media.className = "card-media"
  if (p.imgUrl) {
    const img = document.createElement("img"); img.src = p.imgUrl; img.alt = p.name; img.style.maxWidth="100%"; img.style.maxHeight="100%"; img.style.objectFit="cover"
    media.appendChild(img)
  } else {
    const fb = document.createElement("div"); fb.textContent = (p.img || "IMAGE").toUpperCase(); media.appendChild(fb)
  }
  left.appendChild(media)
  const right = document.createElement("div")
  const price = document.createElement("div")
  price.className = "price"
  price.textContent = formatZMW(p.price)
  const specs = document.createElement("div")
  specs.className = "specs"
  specs.textContent = Object.entries(p.specs).map(([k,v])=>`${k}: ${v}`).join(" • ")
  const buttons = document.createElement("div")
  buttons.className = "hero-cta"
  const add = document.createElement("button")
  add.className = "btn success"
  add.textContent = "Add to Cart"
  add.addEventListener("click", () => {
    State.cart.push(p)
    showToast(`Added to cart • ${formatZMW(p.price)}`)
  })
  const review = document.createElement("button")
  review.className = "btn"
  review.textContent = p.category==="clothing" ? "Review the Item First" : (p.category==="pc" && p.sub==="Laptops") ? "Review the Laptop First" : "Review the Product First"
  review.addEventListener("click", () => {
    modal.remove()
    navigate(`/product/${p.id}`)
  })
  const buy = document.createElement("button")
  buy.className = "btn primary"
  buy.textContent = "Buy Now"
  buy.addEventListener("click", () => {
    State.cart.push(p)
    openCheckoutFlow()
  })
  buttons.append(add, review, buy)
  right.append(price, specs, buttons)
  content.append(head, left, right)
  modal.appendChild(content)
  root.appendChild(modal)
  modal.addEventListener("click", e => { if (e.target === modal) modal.remove() })
}
function renderProduct(id) {
  const p = Catalog.products.find(x => x.id === id)
  const main = el("#main")
  main.innerHTML = ""
  const page = document.createElement("div")
  page.className = "review-page"
  const gallery = document.createElement("div")
  const media = document.createElement("div"); media.className = "card-media"
  if (p.imgUrl) {
    const img = document.createElement("img"); img.src = p.imgUrl; img.alt = p.name; img.style.maxWidth="100%"; img.style.maxHeight="100%"; img.style.objectFit="cover"
    media.appendChild(img)
  } else {
    const fb = document.createElement("div"); fb.textContent = (p.img || "IMAGE").toUpperCase(); media.appendChild(fb)
  }
  gallery.appendChild(media)
  const info = document.createElement("div")
  const price = document.createElement("div")
  price.className = "price"
  price.textContent = formatZMW(p.price)
  const actions = document.createElement("div")
  actions.className = "hero-cta"
  const add = document.createElement("button")
  add.className = "btn success"
  add.textContent = "Add to Cart"
  add.addEventListener("click", () => {
    State.cart.push(p)
    showToast(`Added to cart • ${formatZMW(p.price)}`)
  })
  const buy = document.createElement("button")
  buy.className = "btn primary"
  buy.textContent = "Buy Now"
  buy.addEventListener("click", () => {
    State.cart.push(p)
    navigate("/checkout")
  })
  const need = document.createElement("button")
  need.className = "btn"
  need.textContent = (p.category==="pc" && p.sub==="Laptops") ? "Need help looking for a different kind of laptop?" : "Need help looking for a different kind of product?"
  need.addEventListener("click", () => openAssist())
  actions.append(add, buy, need)
  const table = document.createElement("div")
  table.className = "spec-table"
  Object.entries(p.specs).forEach(([k,v])=>{
    const row = document.createElement("div")
    row.className = "spec-row"
    const lk = document.createElement("div")
    const icon = document.createElement("img"); icon.className="spec-icon"; icon.src = specIcon(k); icon.alt = k
    const labelText = document.createElement("span"); labelText.textContent = k
    lk.append(icon, labelText)
    const lv = document.createElement("div"); lv.textContent = v
    row.append(lk, lv); table.appendChild(row)
  })
  info.append(price, actions, table)
  page.append(gallery, info)
  main.appendChild(page)
  if (p.category === "clothing") {
    const guide = document.createElement("div")
    guide.className = "spec-table"
    ;[
      ["Fabric", p.specs.fabric || p.specs.material || "See description"],
      ["Size Guide", "S: 36–38 • M: 39–41 • L: 42–44"],
      ["Fit", "True to size"]
    ].forEach(([k,v])=>{
      const row = document.createElement("div"); row.className="spec-row"
      const lk = document.createElement("div"); lk.textContent = k
      const lv = document.createElement("div"); lv.textContent = v
      row.append(lk, lv); guide.appendChild(row)
    })
    main.appendChild(guide)
  }
  const recTitle = document.createElement("div")
  recTitle.className = "recommendations"
  recTitle.textContent = p.category==="clothing" ? "Complete the Look" : (p.category==="pc" ? "Compatible Accessories" : p.category==="electronics" ? "Other electronics you might like" : "Other items you might like")
  const track = document.createElement("div")
  track.className = "reco-track"
  let recs = []
  if (p.category === "clothing") {
    const acc = Catalog.products.filter(x => x.category === "accessories").slice(0,6)
    const sameCat = Catalog.products.filter(x => x.category === "clothing" && x.id !== p.id).slice(0,4)
    recs = acc.concat(sameCat)
  } else if (p.category === "pc") {
    const compat = Catalog.products.filter(x => x.category==="pc" && (x.sub==="Hard Drives" || x.sub==="SSDs")).slice(0,6)
    const same = Catalog.products.filter(x => x.category==="pc" && x.id!==p.id).slice(0,4)
    recs = compat.concat(same)
  } else if (p.category === "electronics") {
    recs = Catalog.products.filter(x => x.category==="electronics" && x.id!==p.id).slice(0,8)
  } else {
    recs = Catalog.products.filter(x => x.category === p.category && x.id !== p.id).slice(0,8)
  }
  recs.forEach(it => {
    const mini = document.createElement("div")
    mini.className = "card"
    const m = document.createElement("div"); m.className="card-media"
    if (it.imgUrl) {
      const img = document.createElement("img"); img.src = it.imgUrl; img.alt = it.name; img.style.maxWidth="100%"; img.style.maxHeight="100%"; img.style.objectFit="cover"; m.appendChild(img)
    } else {
      m.textContent = (it.img || "IMAGE").toUpperCase()
    }
    const b = document.createElement("div"); b.className="card-body"
    const tt = document.createElement("div"); tt.textContent = it.name
    const pp = document.createElement("div"); pp.className="price"; pp.textContent = formatCompactZMW(it.price)
    const aa = document.createElement("div"); aa.className="card-actions"
    const addBtn = document.createElement("button"); addBtn.className="btn success"; addBtn.textContent="Add"
    addBtn.addEventListener("click", ()=>{ State.cart.push(it); showToast(`Added • ${formatCompactZMW(it.price)}`) })
    aa.append(addBtn)
    b.append(tt, pp, aa); mini.append(m, b)
    track.appendChild(mini)
  })
  main.append(recTitle, track)
}
function specIcon(k) {
  const m = {
    cpu: "https://img.icons8.com/ios-filled/50/microchip.png",
    ram: "https://img.icons8.com/ios-filled/50/ram.png",
    storage: "https://img.icons8.com/ios-filled/50/hdd.png",
    screen: "https://img.icons8.com/ios-filled/50/monitor.png",
    gpu: "https://img.icons8.com/ios-filled/50/graphics-card.png",
    size: "https://img.icons8.com/ios-filled/50/size.png",
    material: "https://img.icons8.com/ios-filled/50/fabric.png",
    fabric: "https://img.icons8.com/ios-filled/50/fabric.png",
    color: "https://img.icons8.com/ios-filled/50/paint-palette.png",
    notes: "https://img.icons8.com/ios-filled/50/perfume-bottle.png",
    volume: "https://img.icons8.com/ios-filled/50/measure.png",
    type: "https://img.icons8.com/ios-filled/50/headphones.png",
    anc: "https://img.icons8.com/ios-filled/50/sound.png",
    servings: "https://img.icons8.com/ios-filled/50/restaurant.png",
    delivery: "https://img.icons8.com/ios-filled/50/shipped.png",
    movement: "https://img.icons8.com/ios-filled/50/clock.png",
    water: "https://img.icons8.com/ios-filled/50/water.png"
  }
  return m[k] || "https://img.icons8.com/ios-filled/50/circled.png"
}
function renderFooter() {
  const footer = el("#footer")
  footer.innerHTML = ""
  const inner = document.createElement("div")
  inner.className = "footer-inner"
  const brand = document.createElement("div")
  brand.className = "footer-col"
  const brandTitle = document.createElement("div")
  brandTitle.className = "footer-title"
  brandTitle.textContent = "itsShowing/ile langa"
  const brandSub = document.createElement("div")
  brandSub.className = "footer-sub"
  brandSub.textContent = "Your trusted marketplace for quality products"
  brand.append(brandTitle, brandSub)

  const cs = document.createElement("div")
  cs.className = "footer-col"
  const csHead = document.createElement("div")
  csHead.className = "footer-head"
  csHead.textContent = "Customer Service"
  const csLinks = document.createElement("div")
  csLinks.className = "footer-links"
  const l1 = document.createElement("button")
  l1.className = "footer-link"
  l1.textContent = "Help Center"
  l1.addEventListener("click", ()=> navigate("/help"))
  const l2 = document.createElement("button")
  l2.className = "footer-link"
  l2.textContent = "Track Order"
  l2.addEventListener("click", ()=> navigate("/account"))
  const l3 = document.createElement("button")
  l3.className = "footer-link"
  l3.textContent = "Returns"
  l3.addEventListener("click", ()=> openAssist())
  csLinks.append(l1, l2, l3)
  cs.append(csHead, csLinks)

  const about = document.createElement("div")
  about.className = "footer-col"
  const aboutHead = document.createElement("div")
  aboutHead.className = "footer-head"
  aboutHead.textContent = "About Us"
  const aboutLinks = document.createElement("div")
  aboutLinks.className = "footer-links"
  const a1 = document.createElement("button"); a1.className="footer-link"; a1.textContent="Our Story"
  const a2 = document.createElement("button"); a2.className="footer-link"; a2.textContent="Careers"
  const a3 = document.createElement("button"); a3.className="footer-link"; a3.textContent="Terms"
  aboutLinks.append(a1, a2, a3)
  about.append(aboutHead, aboutLinks)

  const contact = document.createElement("div")
  contact.className = "footer-col"
  const contactHead = document.createElement("div")
  contactHead.className = "footer-head"
  contactHead.textContent = "Contact"
  const feedbackBtn = document.createElement("button")
  feedbackBtn.className = "btn primary"
  feedbackBtn.textContent = "Give Feedback"
  feedbackBtn.addEventListener("click", () => openFeedback())
  contact.append(contactHead, feedbackBtn)

  inner.append(brand, cs, about, contact)
  const bottom = document.createElement("div")
  bottom.className = "footer-bottom"
  bottom.textContent = "© 2025 itsShowing/ile langa All rights reserved"
  footer.append(inner, bottom)
}
function openFeedback() {
  const root = el("#modal-root")
  root.innerHTML = ""
  const modal = document.createElement("div")
  modal.className = "modal open feedback-modal"
  const content = document.createElement("div")
  content.className = "modal-content"
  const head = document.createElement("div")
  head.className = "modal-head"
  const t = document.createElement("div"); t.textContent = "We'd love your feedback"
  const x = document.createElement("button"); x.className = "close-x"; x.textContent = "×"
  x.addEventListener("click", () => modal.remove())
  head.append(t,x)
  const options = document.createElement("div")
  options.className = "feedback-options"
  const email = document.createElement("div")
  email.className = "feedback-option"
  const emailIcon = document.createElement("img"); emailIcon.className="spec-icon"; emailIcon.src="https://img.icons8.com/ios-filled/50/new-post.png"; emailIcon.alt="Email"
  const emailBtn = document.createElement("a")
  emailBtn.className = "btn"
  emailBtn.textContent = "Email Us"
  emailBtn.href = "mailto:feedback@itsShowing.example"
  email.append(emailIcon, emailBtn)
  const wa = document.createElement("div")
  wa.className = "feedback-option"
  const waIcon = document.createElement("img"); waIcon.className="spec-icon"; waIcon.src="https://img.icons8.com/ios-filled/50/whatsapp.png"; waIcon.alt="WhatsApp"
  const waBtn = document.createElement("a")
  waBtn.className = "btn"
  waBtn.textContent = "WhatsApp Message"
  waBtn.href = "https://wa.me/0000000000"
  wa.append(waIcon, waBtn)
  const sms = document.createElement("div")
  sms.className = "feedback-option"
  const smsIcon = document.createElement("img"); smsIcon.className="spec-icon"; smsIcon.src="https://img.icons8.com/ios-filled/50/sms.png"; smsIcon.alt="Direct Text"
  const smsBtn = document.createElement("button")
  smsBtn.className = "btn"
  smsBtn.textContent = "Direct Text"
  const smsInput = document.createElement("input")
  smsInput.type = "text"; smsInput.placeholder = "Type your feedback"
  smsBtn.addEventListener("click", async () => {
    try {
      const res = await fetch("https://httpbin.org/post", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: smsInput.value, route: State.route, cartCount: State.cart.length })
      })
      if (res.ok) {
        showToast("Feedback sent successfully")
        modal.remove()
      } else {
        showToast("Failed to send feedback")
      }
    } catch {
      showToast("Network error while sending feedback")
    }
  })
  sms.append(smsIcon, smsInput, smsBtn)
  options.append(email, wa, sms)
  content.append(head, options)
  modal.appendChild(content)
  root.appendChild(modal)
  modal.addEventListener("click", e => { if (e.target === modal) modal.remove() })
}
function openAssist() {
  const root = el("#modal-root")
  root.innerHTML = ""
  const modal = document.createElement("div")
  modal.className = "modal open"
  const content = document.createElement("div")
  content.className = "modal-content"
  const head = document.createElement("div")
  head.className = "modal-head"
  const t = document.createElement("div"); t.textContent = "Guided product assistance"
  const x = document.createElement("button"); x.className = "close-x"; x.textContent = "×"
  x.addEventListener("click", () => modal.remove())
  head.append(t,x)
  const body = document.createElement("div")
  const q = document.createElement("input")
  q.type = "text"; q.placeholder = "Describe what you need..."
  const results = document.createElement("div")
  results.className = "products"
  const send = document.createElement("button")
  send.className = "btn primary"
  send.textContent = "Send request to support"
  send.addEventListener("click", async () => {
    try {
      const res = await fetch("https://httpbin.org/post", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assistanceQuery: q.value, route: State.route })
      })
      if (res.ok) showToast("Support request sent"); else showToast("Support request failed")
    } catch { showToast("Network error while sending request") }
  })
  q.addEventListener("input", () => {
    const s = q.value.toLowerCase()
    results.innerHTML = ""
    Catalog.products.filter(p => (p.name+" "+p.brand+" "+p.sub).toLowerCase().includes(s)).slice(0,8).forEach(p=>{
      results.appendChild(ProductCard(p))
    })
  })
  body.append(q, send, results)
  content.append(head, body)
  modal.appendChild(content)
  root.appendChild(modal)
  modal.addEventListener("click", e => { if (e.target === modal) modal.remove() })
}
function showToast(msg) {
  let t = document.querySelector(".toast")
  if (!t) {
    t = document.createElement("div")
    t.className = "toast"
    document.body.appendChild(t)
  }
  t.textContent = msg
  t.classList.add("show")
  setTimeout(()=>t.classList.remove("show"), 1800)
}
function renderRoute() {
  State.route = parseRoute()
  renderRibbon()
  if (State.route.name === "home") renderHome()
  if (State.route.name === "search") renderSearch(State.route.params.q)
  if (State.route.name === "category") renderCategory(State.route.params.id)
  if (State.route.name === "food") renderFoodDelivery()
  if (State.route.name === "foodVendor") renderVendor(State.route.params.id)
  if (State.route.name === "product") renderProduct(State.route.params.id)
  if (State.route.name === "checkout") renderCheckout()
  if (State.route.name === "orders") renderOrders()
}
function renderFoodDelivery() {
  const main = el("#main"); main.innerHTML = ""
  const top = document.createElement("div"); top.className = "food-topbar"
  const toggle = document.createElement("div"); toggle.className = "toggle"
  const btnDelivery = document.createElement("button"); btnDelivery.textContent = "Delivery"; btnDelivery.className = "active"
  const btnPickup = document.createElement("button"); btnPickup.textContent = "Pickup"
  btnDelivery.addEventListener("click", ()=> { btnDelivery.classList.add("active"); btnPickup.classList.remove("active") })
  btnPickup.addEventListener("click", ()=> { btnPickup.classList.add("active"); btnDelivery.classList.remove("active") })
  toggle.append(btnDelivery, btnPickup)
  const search = document.createElement("div"); search.className = "food-search"
  const input = document.createElement("input"); input.placeholder = "Search for food or groceries."
  const go = document.createElement("button"); go.className="btn"; go.textContent="Search"
  search.append(input, go)
  top.append(toggle, search)
  const chips = document.createElement("div"); chips.className="filter-chips"
  const chipFast = document.createElement("button"); chipFast.className="chip"; chipFast.textContent="Fastest Delivery"
  const chipTop = document.createElement("button"); chipTop.className="chip"; chipTop.textContent="Top Rated"
  const priceMin = document.createElement("input"); priceMin.type="number"; priceMin.placeholder="Min ZMW"; priceMin.className="chip"
  const priceMax = document.createElement("input"); priceMax.type="number"; priceMax.placeholder="Max ZMW"; priceMax.className="chip"
  chips.append(chipFast, chipTop, priceMin, priceMax)
  const vendorsWrap = document.createElement("div"); vendorsWrap.className="vendor-list"
  function apply() {
    let v = Array.from(Catalog.vendors)
    if (chipFast.classList.contains("active")) {
      v.sort((a,b) => {
        const aMin = parseInt(a.eta); const bMin = parseInt(b.eta)
        return aMin - bMin
      })
    } else if (chipTop.classList.contains("active")) {
      v.sort((a,b) => b.rating - a.rating)
    }
    vendorsWrap.innerHTML = ""
    v.forEach(ven => vendorsWrap.appendChild(VendorCard(ven)))
  }
  chipFast.addEventListener("click", ()=> { chipFast.classList.toggle("active"); chipTop.classList.remove("active"); apply() })
  chipTop.addEventListener("click", ()=> { chipTop.classList.toggle("active"); chipFast.classList.remove("active"); apply() })
  input.addEventListener("input", ()=>{
    const s = input.value.toLowerCase()
    vendorsWrap.innerHTML = ""
    Catalog.vendors.filter(v=> (v.name+" "+(v.categories||[]).join(" ")).toLowerCase().includes(s)).forEach(ven => vendorsWrap.appendChild(VendorCard(ven)))
  })
  apply()
  main.append(top, chips, vendorsWrap)
}
function VendorCard(v) {
  const card = document.createElement("div"); card.className="vendor-card"
  const imgWrap = document.createElement("div"); imgWrap.className="image"
  const img = document.createElement("img"); img.src = v.heroUrl; img.alt = v.name; imgWrap.appendChild(img)
  const content = document.createElement("div"); content.className="content"
  const title = document.createElement("div"); title.className="vendor-title"; title.textContent = v.name
  // Removed meta (rating/time) and fee as requested
  content.append(title)
  card.append(imgWrap, content)
  card.addEventListener("click", ()=> navigate(`/food/vendor/${v.id}`))
  return card
}
function renderVendor(id) {
  const v = Catalog.vendors.find(x=>x.id===id)
  const main = el("#main"); main.innerHTML = ""
  const header = document.createElement("div"); header.className = "vendor-card"
  const imgWrap = document.createElement("div"); imgWrap.className="image"
  const img = document.createElement("img"); img.src=v.heroUrl; img.alt=v.name; imgWrap.appendChild(img)
  const content = document.createElement("div"); content.className="content"
  const title = document.createElement("div"); title.className="vendor-title"; title.textContent = v.name
  // Removed meta (rating/time) and fee as requested
  content.append(title)
  header.append(imgWrap, content)
  main.appendChild(header)
  const itemsWrap = document.createElement("div"); itemsWrap.className="food-items"
  Catalog.products.filter(p=>p.category==="food" && p.vendor===id).forEach(item=>{
    itemsWrap.appendChild(FoodItemCard(item))
  })
  main.appendChild(itemsWrap)
}
function FoodItemCard(p) {
  const card = document.createElement("div"); card.className = "food-item-card"
  const imgWrap = document.createElement("div"); imgWrap.className="image"
  const img = document.createElement("img"); img.src = p.imgUrl; img.alt = p.name; imgWrap.appendChild(img)
  const body = document.createElement("div"); body.className = "body"
  const title = document.createElement("div"); title.textContent = p.name
  const sub = document.createElement("div"); sub.className="specs";
  const vinfo = Catalog.vendors.find(v=>v.id===p.vendor)
  const vname = vinfo ? vinfo.name : p.brand
  sub.textContent = p.menuCategory + " • " + vname
  const price = document.createElement("div"); price.className="price"; price.textContent = formatZMW(p.price)
  const actions = document.createElement("div"); actions.className="food-actions"
  const add = document.createElement("button"); add.className="btn success"; add.textContent="Add to Basket"
  add.addEventListener("click", ()=> { State.cart.push(p); showToast(`Added to basket • ${formatZMW(p.price)}`) })
  const customize = document.createElement("button"); customize.className="btn"; customize.textContent="Customize Meal"
  customize.addEventListener("click", ()=> openCustomizeModal(p))
  const review = document.createElement("button"); review.className="btn"; review.textContent="Review First"
  review.addEventListener("click", ()=> navigate(`/product/${p.id}`))
  const buy = document.createElement("button"); buy.className="btn primary"; buy.textContent="Buy Now"
  buy.addEventListener("click", ()=> { State.cart.push(p); openCheckoutFlow() })
  actions.append(add, review, buy, customize)
  body.append(title, sub, price, actions)
  card.append(imgWrap, body)
  return card
}
function openCustomizeModal(p) {
  const root = el("#modal-root"); root.innerHTML = ""
  const modal = document.createElement("div"); modal.className="modal open"
  const content = document.createElement("div"); content.className="modal-content"
  const head = document.createElement("div"); head.className="modal-head"
  const t = document.createElement("div"); t.textContent = "Customize Meal"
  const x = document.createElement("button"); x.className="close-x"; x.textContent="×"; x.addEventListener("click", ()=> modal.remove())
  head.append(t,x)
  const body = document.createElement("div")
  const spice = document.createElement("select"); spice.innerHTML = `<option>Spice: Mild</option><option>Spice: Medium</option><option>Spice: Hot</option>`
  const sides = document.createElement("select"); sides.innerHTML = `<option>Side: Fries</option><option>Side: Salad</option><option>Side: Bread</option>`
  const cta = document.createElement("div"); const save = document.createElement("button"); save.className="btn success"; save.textContent="Add to Basket"
  save.addEventListener("click", ()=> { State.cart.push({ ...p, custom: { spice: spice.value, side: sides.value } }); showToast("Added customized meal"); modal.remove() })
  cta.appendChild(save)
  body.append(spice, sides, cta)
  content.append(head, body)
  modal.appendChild(content); root.appendChild(modal)
  modal.addEventListener("click", e => { if (e.target === modal) modal.remove() })
}
function renderCheckout() {
  const main = el("#main")
  main.innerHTML = ""
  const wrap = document.createElement("div")
  wrap.className = "grid"
  const summary = document.createElement("div")
  const total = State.cart.reduce((sum,p)=>sum+p.price,0)
  summary.innerHTML = `<div class="price">Total • ${formatZMW(total)}</div>`
  const cta = document.createElement("div")
  const pay = document.createElement("button"); pay.className = "btn primary"; pay.textContent = "Proceed to Payment"
  pay.addEventListener("click", async ()=> {
    try {
      const res = await fetch("https://httpbin.org/post", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order: State.cart.map(p=>({id:p.id, name:p.name, price:p.price})), total })
      })
      if (res.ok) {
        State.orders.push({ id: "ord_"+Date.now(), items: State.cart.map(p=>({id:p.id, name:p.name, price:p.price})), total, ts: new Date().toISOString() })
        showToast("Order submitted")
        const first = State.cart[0]
        const v = first && first.vendor ? Catalog.vendors.find(x=>x.id===first.vendor)?.name : (first?.brand || "itsShowing")
        openOrderScheduleFlow({ address: "", vendor: v, total })
      } else {
        showToast("Payment failed to initialize")
      }
    } catch {
      showToast("Network error during payment")
    }
  })
  cta.appendChild(pay)
  wrap.append(summary, cta)
  main.appendChild(wrap)
}
function renderOrders() {
  const main = el("#main")
  main.innerHTML = ""
  const page = document.createElement("div")
  page.className = "grid"
  const purchasedWrap = document.createElement("section"); purchasedWrap.className="products"
  const purchasedTitle = document.createElement("div"); purchasedTitle.className="recommendations"; purchasedTitle.textContent="Purchased"
  const flatPurchased = State.orders.flatMap(o => o.items.map(it => Catalog.products.find(p=>p.id===it.id) || { name: it.name, price: it.price, img: "IMAGE" }))
  if (flatPurchased.length === 0) {
    const empty = document.createElement("div"); empty.className="specs"; empty.textContent="No purchases yet"
    purchasedWrap.appendChild(empty)
  } else {
    flatPurchased.forEach(p => purchasedWrap.appendChild(ProductCard(p)))
  }
  const cartWrap = document.createElement("section"); cartWrap.className="products"
  const cartTitle = document.createElement("div"); cartTitle.className="recommendations"; cartTitle.textContent="In Cart"
  State.cart.forEach(p => cartWrap.appendChild(ProductCard(p)))
  main.append(purchasedTitle, purchasedWrap, cartTitle, cartWrap)
}
function openCheckoutFlow() {
  const root = el("#modal-root")
  root.innerHTML = ""
  const modal = document.createElement("div")
  modal.className = "modal open checkout-modal"
  const content = document.createElement("div")
  content.className = "modal-content"
  const head = document.createElement("div")
  head.className = "modal-head"
  const t = document.createElement("div"); t.textContent = "Delivery Information"
  const x = document.createElement("button"); x.className = "close-x"; x.textContent = "×"
  x.addEventListener("click", () => modal.remove())
  head.append(t, x)
  const body = document.createElement("div")
  const country = document.createElement("select")
  country.className = "select"
  country.innerHTML = GeoData.countries.map(c=>`<option value="${c.id}">${c.name}</option>`).join("")
  country.value = "ZM"
  const region = document.createElement("select")
  region.className = "select"
  function setRegions() {
    const c = GeoData.countries.find(x=>x.id===country.value) || GeoData.countries[0]
    region.innerHTML = c.regions.map(r=>`<option>${r}</option>`).join("")
    region.value = c.regions[0]
  }
  setRegions()
  country.addEventListener("change", setRegions)
  const addr = document.createElement("input")
  addr.type = "text"; addr.placeholder = "Enter delivery address"
  const addrErr = document.createElement("div"); addrErr.className="field-error"
  const suggest = document.createElement("div"); suggest.className="suggestion-list"
  function renderSuggestions() {
    const s = addr.value.toLowerCase()
    suggest.innerHTML = ""
    if (s.length < 2) return
    AddressHints.filter(x=>x.toLowerCase().includes(s)).slice(0,8).forEach(h=>{
      const b = document.createElement("button"); b.className="suggestion-item"; b.textContent=h
      b.addEventListener("click", ()=> { addr.value = h; suggest.innerHTML = "" })
      suggest.appendChild(b)
    })
  }
  addr.addEventListener("input", renderSuggestions)
  const toggles = document.createElement("div"); toggles.className = "checkout-row"
  const instrBtn = document.createElement("button"); instrBtn.className = "btn"; instrBtn.textContent = "Driver/Deliverer Instructions"
  const instrArea = document.createElement("textarea"); instrArea.placeholder = "Type specific delivery notes"; instrArea.style.display = "none"
  instrBtn.addEventListener("click", () => { instrArea.style.display = instrArea.style.display === "none" ? "block" : "none" })
  const commRow = document.createElement("div"); commRow.className = "checkout-row"
  const commLabel = document.createElement("span"); commLabel.textContent = "I can only communicate in text."
  const commSwitch = document.createElement("button"); commSwitch.className = "switch"; commSwitch.textContent = "Open"
  commSwitch.addEventListener("click", ()=> {
    const on = commSwitch.classList.toggle("on")
    commSwitch.textContent = on ? "Close" : "Open"
  })
  commRow.append(commLabel, commSwitch)
  toggles.append(instrBtn)
  const someone = document.createElement("button"); someone.className = "btn"; someone.textContent = "Request/buy for someone else"
  someone.addEventListener("click", () => openRecipientOverlay(modal))
  const footer = document.createElement("div"); footer.className = "checkout-footer"
  const total = State.cart.reduce((sum,p)=>sum+p.price,0)
  const summary = document.createElement("div"); summary.className="price"; summary.textContent = `Total • ${formatZMW(total)}`
  const back = document.createElement("button"); back.className="btn"; back.textContent="Back"
  back.addEventListener("click", ()=> modal.remove())
  const place = document.createElement("button"); place.className="btn primary"; place.textContent="Place Order"
  place.addEventListener("click", async ()=> {
    let valid = true
    addrErr.textContent = ""
    if (!addr.value || addr.value.trim().length < 6) { addrErr.textContent = "Please enter a valid address"; valid = false }
    if (!country.value) valid = false
    if (!region.value) valid = false
    if (!valid) return
    try {
      const res = await fetch("https://httpbin.org/post", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          country: country.value,
          region: region.value,
          address: addr.value,
          instructions: instrArea.value,
          textOnly: commSwitch.classList.contains("on"),
          items: State.cart.map(p=>({id:p.id, name:p.name, price:p.price})),
          total
        })
      })
      if (res.ok) {
        State.orders.push({ id: "ord_"+Date.now(), items: State.cart.map(p=>({id:p.id, name:p.name, price:p.price})), total, ts: new Date().toISOString() })
        showToast("Order placed")
        const first = State.cart[0]
        const v = first && first.vendor ? Catalog.vendors.find(x=>x.id===first.vendor)?.name : (first?.brand || "itsShowing")
        modal.remove()
        openOrderScheduleFlow({ address: addr.value, vendor: v, total })
      } else {
        showToast("Failed to place order")
      }
    } catch {
      showToast("Network error during order")
    }
  })
  footer.append(summary, back, place)
  body.append(country, region, addr, addrErr, suggest, toggles, instrArea, commRow, someone)
  content.append(head, body, footer)
  modal.appendChild(content)
  root.appendChild(modal)
  modal.addEventListener("click", e => { if (e.target === modal) modal.remove() })
}
function openRecipientOverlay(parentModal) {
  const root = el("#modal-root")
  const overlay = document.createElement("div")
  overlay.className = "modal open checkout-overlay"
  const content = document.createElement("div")
  content.className = "modal-content"
  const head = document.createElement("div")
  head.className = "modal-head"
  const t = document.createElement("div"); t.textContent = "Recipient Details"
  const x = document.createElement("button"); x.className = "close-x"; x.textContent = "×"
  x.addEventListener("click", () => overlay.remove())
  head.append(t, x)
  const body = document.createElement("div")
  const nameRow = document.createElement("div"); nameRow.className="checkout-row"
  const name = document.createElement("input"); name.type="text"; name.placeholder="Name"
  const pick = document.createElement("button"); pick.className="btn"; pick.textContent="Select from Contacts"
  const phone = document.createElement("input"); phone.type="tel"; phone.placeholder="Phone Number"
  const nameErr = document.createElement("div"); nameErr.className="field-error"
  const phoneErr = document.createElement("div"); phoneErr.className="field-error"
  nameRow.append(name, pick)
  const done = document.createElement("button"); done.className="btn primary"; done.textContent="Done"
  done.addEventListener("click", ()=> {
    nameErr.textContent = ""; phoneErr.textContent = ""
    if (!validateName(name.value)) { nameErr.textContent = "Enter a valid name"; return }
    if (!validatePhoneZMW(phone.value)) { phoneErr.textContent = "Enter a valid phone (e.g., +2609xxxxxxxx)"; return }
    State.checkout.recipient = { name: name.value.trim(), phone: phone.value.trim() }
    overlay.remove()
    showToast("Recipient saved")
  })
  body.append(nameRow, nameErr, phone, phoneErr, done)
  content.append(head, body)
  overlay.appendChild(content)
  root.appendChild(overlay)
  overlay.addEventListener("click", e => { if (e.target === overlay) overlay.remove() })
}
function openOrderScheduleFlow(ctx) {
  const root = el("#modal-root")
  root.innerHTML = ""
  const modal = document.createElement("div")
  modal.className = "modal open selection-modal"
  const content = document.createElement("div")
  content.className = "modal-content"
  const head = document.createElement("div")
  head.className = "modal-head"
  const t = document.createElement("div"); t.textContent = formatLongDate(new Date())
  const x = document.createElement("button"); x.className = "close-x"; x.textContent = "×"
  x.addEventListener("click", () => { modal.remove(); navigate("/home") })
  head.append(t, x)
  const body = document.createElement("div")
  const q1 = document.createElement("div"); q1.textContent = "When do you want your product to be delivered?"
  const dt = document.createElement("input"); dt.type="datetime-local"
  const info = document.createElement("div"); info.className="specs"; info.textContent = "We require a minimum 20-minute lead time for all deliveries. Can you please specify a delivery time after that point? or do you want immediately after 20 minutes?"
  const actions = document.createElement("div"); actions.className="hero-cta"
  const immediate = document.createElement("button"); immediate.className="btn primary"; immediate.textContent="Immediately after 20 minutes"
  immediate.addEventListener("click", ()=> {
    const start = new Date(Date.now() + 20*60*1000)
    openLiveTracking({ vendor: ctx.vendor, address: ctx.address, eta: start })
  })
  const schedule = document.createElement("button"); schedule.className="btn"; schedule.textContent="Schedule"
  schedule.addEventListener("click", ()=> {
    openScheduledNotification()
  })
  actions.append(immediate, schedule)
  body.append(q1, dt, info, actions)
  content.append(head, body)
  modal.appendChild(content)
  root.appendChild(modal)
  modal.addEventListener("click", e => { if (e.target === modal) modal.remove() })
}
function openLiveTracking(ctx) {
  const root = el("#modal-root")
  root.innerHTML = ""
  const modal = document.createElement("div")
  modal.className = "modal open tracking-modal"
  const content = document.createElement("div")
  content.className = "modal-content"
  const head = document.createElement("div")
  head.className = "modal-head"
  const t = document.createElement("div"); t.textContent = "Looking for a deliverer... there are several nearby."
  const x = document.createElement("button"); x.className = "close-x"; x.textContent = "×"
  x.addEventListener("click", () => modal.remove())
  head.append(t, x)
  const body = document.createElement("div")
  const chain = document.createElement("div"); chain.className="tracking-chain"
  const A = document.createElement("div"); A.className="point"
  const Aicon = document.createElement("div"); Aicon.className="pin red"
  const Alabel = document.createElement("div"); Alabel.textContent = ctx.vendor || "Vendor"
  A.append(Aicon, Alabel)
  const addStop = document.createElement("button"); addStop.className="add-stop"; addStop.textContent = "+ Add stop"
  const stopInput = document.createElement("input"); stopInput.type="text"; stopInput.placeholder="Add stop address"; stopInput.style.display="none"
  addStop.addEventListener("click", ()=> { stopInput.style.display = "block" })
  const B = document.createElement("div"); B.className="point"
  const Bicon = document.createElement("div"); Bicon.className="pin"
  const Binput = document.createElement("input"); Binput.type="text"; Binput.placeholder="Destination address"; Binput.value = ctx.address || ""
  B.append(Bicon, Binput)
  chain.append(A, addStop, stopInput, B)
  const footer = document.createElement("div"); footer.className="tracking-footer"
  const details = document.createElement("button"); details.className="btn"; details.textContent="Ride Details"
  const cancel = document.createElement("button"); cancel.className="cancel-link"; cancel.textContent="Cancel Order"
  const summary = document.createElement("div"); summary.className="price"; summary.textContent = "Total • " + formatZMW(State.cart.reduce((s,p)=>s+p.price,0))
  details.addEventListener("click", ()=> {
    const box = document.createElement("div"); box.className="ride-box"
    const driver = document.createElement("div"); driver.textContent = "Deliverer: Musa • Vehicle: Toyota Corolla • Plate: ALB 1234"
    box.appendChild(driver)
    body.appendChild(box)
  })
  cancel.addEventListener("click", ()=> { modal.remove(); showToast("Order canceled") })
  footer.append(summary, details, cancel)
  body.append(chain)
  content.append(head, body, footer)
  modal.appendChild(content)
  root.appendChild(modal)
  modal.addEventListener("click", e => { if (e.target === modal) modal.remove() })
}
function openScheduledNotification() {
  const root = el("#modal-root")
  root.innerHTML = ""
  const modal = document.createElement("div")
  modal.className = "modal open scheduled-modal"
  const content = document.createElement("div")
  content.className = "modal-content"
  const head = document.createElement("div")
  head.className = "modal-head"
  const t = document.createElement("div"); t.textContent = "Alright, we will notify you when your ride is on its way."
  const x = document.createElement("button"); x.className = "close-x danger"; x.textContent = "×"
  x.addEventListener("click", () => { modal.remove(); navigate("/home") })
  head.append(t, x)
  const body = document.createElement("div")
  content.append(head, body)
  modal.appendChild(content)
  root.appendChild(modal)
  modal.addEventListener("click", e => { if (e.target === modal) modal.remove() })
}
window.addEventListener("hashchange", renderRoute)
window.addEventListener("DOMContentLoaded", () => {
  mount()
  smokeTests()
})
function smokeTests() {
  const a = formatZMW(12345.6) === "ZMW 12,345.60"
  const b = formatCompactZMW(12000) === "ZMW 12.0k"
  if (!(a && b)) showToast("Currency format error")
}
