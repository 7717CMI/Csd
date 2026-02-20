/**
 * Competitive Intelligence Data Generator
 * Generates data for competitive dashboard and market share analysis
 * Last updated: 2024
 */

import { CHART_COLORS } from '@/lib/chart-theme'

export interface Proposition {
  title: string
  description: string
  category: string
}

export interface CompanyData {
  id: string
  name: string
  headquarters: string
  ceo: string
  yearEstablished: number
  portfolio: string
  strategies: string[]
  regionalStrength: string
  overallRevenue: number // in INR Crores
  segmentalRevenue: number // in INR Crores for 2024
  marketShare: number // percentage
  propositions?: Proposition[] // Dynamic propositions array
}

export interface MarketShareData {
  company: string
  marketShare: number
  color: string
}

export interface CompetitiveIntelligenceData {
  metadata: {
    market: string
    year: number
    currency: string
    revenue_unit: string
    total_companies: number
  }
  companies: CompanyData[]
  market_share_data: MarketShareData[]
}

let cachedData: CompetitiveIntelligenceData | null = null

/**
 * Parse competitive intelligence CSV row and extract propositions
 */
function parsePropositionsFromRow(row: Record<string, any>): Proposition[] {
  const propositions: Proposition[] = []
  
  // Look for proposition fields (Proposition 1 Title, Proposition 1 Description, etc.)
  let propIndex = 1
  while (true) {
    const titleKey = `Proposition ${propIndex} Title`
    const descKey = `Proposition ${propIndex} Description`
    const catKey = `Proposition ${propIndex} Category`
    
    const title = row[titleKey]?.toString().trim()
    const description = row[descKey]?.toString().trim()
    const category = row[catKey]?.toString().trim()
    
    // If no title, stop looking for more propositions
    if (!title || title === 'N/A' || title === '') {
      break
    }
    
    propositions.push({
      title,
      description: description || '',
      category: category || 'General'
    })
    
    propIndex++
    
    // Safety limit - prevent infinite loops
    if (propIndex > 10) break
  }
  
  return propositions
}

/**
 * Parse competitive intelligence data from CSV/JSON format
 */
export function parseCompetitiveIntelligenceFromData(rows: Record<string, any>[]): CompanyData[] {
  return rows.map((row, index) => {
    const marketShare = parseFloat(row['Market Share (%)']?.toString().replace('%', '') || '0')
    const revenue = generateRevenue(marketShare)
    
    // Parse propositions from row
    const propositions = parsePropositionsFromRow(row)
    
    // Get company name for color lookup
    const companyName = row['Company Name']?.toString() || ''
    const color = companyColors[companyName] || companyColors['Others'] || '#94a3b8'
    
    return {
      id: (row['Company ID'] || companyName.toLowerCase().replace(/\s+/g, '-') || `company-${index}`).toString(),
      name: companyName,
      headquarters: row['Headquarters']?.toString() || '',
      ceo: row['CEO']?.toString() || '',
      yearEstablished: parseInt(row['Year Established']?.toString() || '0'),
      portfolio: row['Product/Service Portfolio']?.toString() || '',
      strategies: (row['Strategies (comma-separated)']?.toString() || '').split(',').map((s: string) => s.trim()).filter(Boolean),
      regionalStrength: row['Regional Strength']?.toString() || '',
      overallRevenue: parseFloat(row['Overall Revenue (INR Cr)']?.toString() || revenue.overall.toString()),
      segmentalRevenue: parseFloat(row['Segmental Revenue (INR Cr)']?.toString() || revenue.segmental.toString()),
      marketShare: marketShare,
      propositions: propositions.length > 0 ? propositions : undefined,
      color: color
    }
  })
}

/**
 * Load competitive intelligence data from store or API
 */
export async function loadCompetitiveIntelligenceData(): Promise<CompetitiveIntelligenceData | null> {
  if (cachedData) {
    return cachedData
  }

  // Try to get data from store first (if uploaded via dashboard builder)
  // Only try this in browser environment (client-side)
  if (typeof window !== 'undefined') {
    try {
      const { useDashboardStore } = require('./store')
      const store = useDashboardStore.getState()
      
      if (store.competitiveIntelligenceData && store.competitiveIntelligenceData.rows && store.competitiveIntelligenceData.rows.length > 0) {
        console.log('Using competitive intelligence data from store')
        // Parse the store data
        const companies = parseCompetitiveIntelligenceFromData(store.competitiveIntelligenceData.rows)
        
        // Calculate market share data
        const marketShareData = companies.map((company, index) => ({
          company: company.name,
          marketShare: company.marketShare,
          color: CHART_COLORS.primary[index % CHART_COLORS.primary.length]
        }))
        
        const data: CompetitiveIntelligenceData = {
          metadata: {
            market: 'Competitive Intelligence Market',
            year: 2024,
            currency: 'INR',
            revenue_unit: 'Cr',
            total_companies: companies.length
          },
          companies,
          market_share_data: marketShareData
        }
        
        // Cache the data
        cachedData = data
        return cachedData
      }
    } catch (error) {
      console.warn('Could not access store for competitive intelligence data:', error)
    }
  }

  try {
    // Try to load from API endpoint
    const response = await fetch('/api/load-competitive-intelligence', {
      cache: 'no-store'
    })
    
    if (!response.ok) {
      // If file not found, return null to use fallback data
      if (response.status === 404) {
        console.log('Competitive intelligence CSV not found, using fallback data')
        return null
      }
      throw new Error(`Failed to load competitive intelligence: ${response.statusText}`)
    }
    
    const data = await response.json()
    
    // Cache the data
    cachedData = data as CompetitiveIntelligenceData
    
    return cachedData
  } catch (error) {
    console.error('Error loading competitive intelligence data:', error)
    // Return null to use fallback data
    return null
  }
}

// Top companies in India Glass Bottle Market
const companies = [
  'Hindustan National Glass',
  'Piramal Glass',
  'AGI Glaspac',
  'Borosil Glass Works',
  'Empire Industries',
  'Asahi India Glass',
  'La Opala RG',
  'Haldyn Glass',
  'Others'
]

// Company colors using the enterprise palette
const companyColors: Record<string, string> = {
  'Hindustan National Glass': '#52B69A',
  'Piramal Glass': '#34A0A4',
  'AGI Glaspac': '#D9ED92',
  'Borosil Glass Works': '#184E77',
  'Empire Industries': '#B5E48C',
  'Asahi India Glass': '#1E6091',
  'La Opala RG': '#168AAD',
  'Haldyn Glass': '#1A759F',
  'Others': '#99D98C'
}

// Headquarters locations
const headquarters: Record<string, string> = {
  'Hindustan National Glass': 'Kolkata, India',
  'Piramal Glass': 'Mumbai, India',
  'AGI Glaspac': 'Hyderabad, India',
  'Borosil Glass Works': 'Mumbai, India',
  'Empire Industries': 'Mumbai, India',
  'Asahi India Glass': 'Gurugram, India',
  'La Opala RG': 'Kolkata, India',
  'Haldyn Glass': 'Vadodara, India',
  'Others': 'Various'
}

// CEOs (simulated names)
const ceos: Record<string, string> = {
  'Hindustan National Glass': 'Sanjay Somany',
  'Piramal Glass': 'Vijay Shah',
  'AGI Glaspac': 'Rajesh Khosla',
  'Borosil Glass Works': 'Shreevar Kheruka',
  'Empire Industries': 'Anand Chabria',
  'Asahi India Glass': 'Suresh Kumar',
  'La Opala RG': 'Ajit Jhunjhunwala',
  'Haldyn Glass': 'Pradeep Jain',
  'Others': 'Multiple'
}

// Year established
const yearEstablished: Record<string, number> = {
  'Hindustan National Glass': 1946,
  'Piramal Glass': 1984,
  'AGI Glaspac': 1972,
  'Borosil Glass Works': 1962,
  'Empire Industries': 1981,
  'Asahi India Glass': 1984,
  'La Opala RG': 1988,
  'Haldyn Glass': 1965,
  'Others': 0
}

// Product portfolios
const portfolios: Record<string, string> = {
  'Hindustan National Glass': 'Beer Bottles, CSD Bottles, Food & Beverage Containers',
  'Piramal Glass': 'Pharmaceutical Bottles, Cosmetic Containers, CSD Bottles',
  'AGI Glaspac': 'Beer Bottles, Liquor Bottles, Food Jars',
  'Borosil Glass Works': 'Lab Glass, Kitchen Glass, Industrial Glass',
  'Empire Industries': 'Glass Bottles, Packaging Solutions',
  'Asahi India Glass': 'Float Glass, Automotive Glass, Container Glass',
  'La Opala RG': 'Tableware, Opal Glass, Container Glass',
  'Haldyn Glass': 'Container Glass, Pharmaceutical Glass',
  'Others': 'Various Glass Products'
}

// Regional strengths
const regionalStrengths: Record<string, string> = {
  'Hindustan National Glass': 'North India, East India',
  'Piramal Glass': 'West India, South India',
  'AGI Glaspac': 'South India, West India',
  'Borosil Glass Works': 'West India, North India',
  'Empire Industries': 'West India, South India',
  'Asahi India Glass': 'North India, West India',
  'La Opala RG': 'East India, North India',
  'Haldyn Glass': 'West India, South India',
  'Others': 'Pan India'
}

// Market share percentages (must sum to 100)
const marketShares: Record<string, number> = {
  'Hindustan National Glass': 28.0,
  'Piramal Glass': 18.0,
  'AGI Glaspac': 15.0,
  'Borosil Glass Works': 10.0,
  'Empire Industries': 7.0,
  'Asahi India Glass': 6.0,
  'La Opala RG': 4.0,
  'Haldyn Glass': 3.0,
  'Others': 9.0
}

// Generate strategies based on company type
function generateStrategies(company: string): string[] {
  const strategyMap: Record<string, string[]> = {
    'Hindustan National Glass': ['Capacity Expansion', 'Lightweight Bottles', 'Sustainability'],
    'Piramal Glass': ['Premium Packaging', 'Export Growth', 'Innovation'],
    'AGI Glaspac': ['Beer Segment Focus', 'New Plants', 'Cost Optimization'],
    'Borosil Glass Works': ['Product Diversification', 'Brand Building', 'Technology Upgrade'],
    'Empire Industries': ['Regional Expansion', 'Quality Focus', 'Customer Partnerships'],
    'Asahi India Glass': ['Float Glass Leadership', 'Container Growth', 'Joint Ventures'],
    'La Opala RG': ['Tableware Expansion', 'Premium Segment', 'Distribution Growth'],
    'Haldyn Glass': ['Pharmaceutical Focus', 'Niche Markets', 'Automation'],
    'Others': ['Regional Focus', 'Price Competition', 'Market Specific']
  }

  return strategyMap[company] || ['Market Development', 'Product Innovation', 'Strategic Partnerships']
}

// Generate propositions based on company type
function generatePropositions(company: string): Proposition[] {
  const propositionMap: Record<string, Proposition[]> = {
    'Hindustan National Glass': [
      { title: 'Largest Manufacturer', description: 'India\'s largest glass bottle manufacturer with 5 plants across the country', category: 'Manufacturing Scale' },
      { title: 'Sustainable Packaging', description: 'Lightweight bottle technology reducing raw material usage by 20%', category: 'Sustainability' },
      { title: 'Pan-India Distribution', description: 'Distribution network covering all major beverage markets in India', category: 'Market Reach' }
    ],
    'Piramal Glass': [
      { title: 'Premium Packaging Solutions', description: 'Specialty glass for premium beverages and pharmaceutical applications', category: 'Product Innovation' },
      { title: 'Global Export Leader', description: 'Exports to 50+ countries with international quality certifications', category: 'Export' },
      { title: 'Custom Design Capability', description: 'In-house mould design and custom bottle shapes for brand differentiation', category: 'Design' }
    ],
    'AGI Glaspac': [
      { title: 'Beer Bottle Specialist', description: 'Leading supplier of amber beer bottles to major Indian breweries', category: 'Beer Segment' },
      { title: 'Capacity Expansion', description: 'New greenfield plant adding 500 TPD capacity by 2025', category: 'Growth' },
      { title: 'Quality Consistency', description: 'ISO certified with Six Sigma quality management system', category: 'Quality Standards' }
    ],
    'Borosil Glass Works': [
      { title: 'Technology Leadership', description: 'Advanced glass forming technology with European furnace designs', category: 'Technology' },
      { title: 'Brand Recognition', description: 'Strong consumer brand with premium positioning in Indian market', category: 'Brand Value' },
      { title: 'Product Diversification', description: 'Portfolio spanning lab glass, kitchen glass, and container glass', category: 'Diversification' }
    ],
    'Empire Industries': [
      { title: 'Cost-Effective Production', description: 'Optimized manufacturing costs through process automation', category: 'Cost Leadership' },
      { title: 'Regional Partnerships', description: 'Strategic tie-ups with regional beverage brands', category: 'Partnerships' },
      { title: 'Quick Turnaround', description: 'Fast order-to-delivery cycle for seasonal demand spikes', category: 'Service' }
    ],
    'Asahi India Glass': [
      { title: 'Japanese Technology', description: 'Access to Asahi Group\'s global glass manufacturing technology', category: 'Technology' },
      { title: 'Container Glass Growth', description: 'Expanding container glass division for beer and CSD markets', category: 'Growth Strategy' },
      { title: 'Sustainability Initiatives', description: 'Cullet recycling programs reducing energy consumption by 30%', category: 'Sustainability' }
    ],
    'La Opala RG': [
      { title: 'Premium Tableware', description: 'India\'s leading opal glass tableware manufacturer', category: 'Premium Segment' },
      { title: 'Distribution Excellence', description: 'Extensive retail and institutional distribution network', category: 'Distribution' },
      { title: 'Brand Building', description: 'Strong brand equity in premium glass segment', category: 'Branding' }
    ],
    'Haldyn Glass': [
      { title: 'Pharmaceutical Expertise', description: 'Specialized glass containers for pharmaceutical industry', category: 'Pharma Focus' },
      { title: 'Niche Market Leader', description: 'Strong position in specialty glass containers', category: 'Specialization' },
      { title: 'Quality Certifications', description: 'GMP and ISO certified manufacturing facilities', category: 'Quality' }
    ],
    'Others': [
      { title: 'Regional Presence', description: 'Strong local market presence with regional manufacturing', category: 'Regional Focus' },
      { title: 'Price Competitiveness', description: 'Competitive pricing for standard bottle formats', category: 'Price Advantage' },
      { title: 'Custom Solutions', description: 'Flexible manufacturing for small and medium beverage brands', category: 'Flexibility' }
    ]
  }

  return propositionMap[company] || [
    { title: 'Market Development', description: 'Expanding into new markets and segments', category: 'Market Strategy' },
    { title: 'Product Innovation', description: 'Continuous R&D and product development', category: 'Innovation' },
    { title: 'Strategic Partnerships', description: 'Building alliances for market expansion', category: 'Partnerships' }
  ]
}

// Generate revenue based on market share
function generateRevenue(marketShare: number): { overall: number, segmental: number } {
  // Total market size approximately 5000 INR Crores
  const totalMarketSize = 5000
  const segmentalRevenue = (marketShare / 100) * totalMarketSize
  
  // Overall revenue is typically 3-5x the segmental revenue (company has other products)
  const multiplier = 3 + Math.random() * 2
  const overallRevenue = segmentalRevenue * multiplier
  
  return {
    overall: Math.round(overallRevenue),
    segmental: Math.round(segmentalRevenue)
  }
}

/**
 * Generate competitive intelligence data for all companies
 * Now loads from store, JSON file, or fallback to hardcoded data
 * Can also accept parsed CSV data
 */
export async function generateCompetitiveData(csvData?: Record<string, any>[]): Promise<CompanyData[]> {
  // If CSV data is provided, parse it
  if (csvData && csvData.length > 0) {
    return parseCompetitiveIntelligenceFromData(csvData)
  }
  
  // Try to get data from store first (only in browser environment)
  if (typeof window !== 'undefined') {
    try {
      const { useDashboardStore } = require('./store')
      const store = useDashboardStore.getState()
      
      if (store.competitiveIntelligenceData && store.competitiveIntelligenceData.rows && store.competitiveIntelligenceData.rows.length > 0) {
        console.log('Using competitive intelligence data from store for generateCompetitiveData')
        return parseCompetitiveIntelligenceFromData(store.competitiveIntelligenceData.rows)
      }
    } catch (error) {
      console.warn('Could not access store for competitive intelligence data:', error)
    }
  }
  
  const jsonData = await loadCompetitiveIntelligenceData()
  
  if (jsonData && jsonData.companies) {
    return jsonData.companies
  }
  
  // Fallback to hardcoded data
  return companies.map(company => {
    const revenue = generateRevenue(marketShares[company])
    
    // Generate sample propositions based on company
    const propositions: Proposition[] = generatePropositions(company)
    
    return {
      id: company.toLowerCase().replace(/\s+/g, '-'),
      name: company,
      headquarters: headquarters[company],
      ceo: ceos[company],
      yearEstablished: yearEstablished[company],
      portfolio: portfolios[company],
      strategies: generateStrategies(company),
      regionalStrength: regionalStrengths[company],
      overallRevenue: revenue.overall,
      segmentalRevenue: revenue.segmental,
      marketShare: marketShares[company],
      propositions,
      color: companyColors[company]
    }
  })
}

/**
 * Generate market share data for pie chart
 * Now loads from JSON file, with fallback to hardcoded data
 * Groups smaller companies into "Others" to reduce clutter
 */
export async function generateMarketShareData(showTopN: number = 10): Promise<MarketShareData[]> {
  const jsonData = await loadCompetitiveIntelligenceData()
  
  let allData: MarketShareData[]
  
  if (jsonData && jsonData.market_share_data) {
    allData = jsonData.market_share_data
  } else {
    // Fallback to hardcoded data
    allData = companies.map(company => ({
      company,
      marketShare: marketShares[company],
      color: companyColors[company]
    }))
  }
  
  // Sort by market share (descending)
  const sorted = [...allData].sort((a, b) => b.marketShare - a.marketShare)
  
  // Take top N companies
  const topCompanies = sorted.slice(0, showTopN)
  
  // Group the rest into "Others"
  const othersShare = sorted.slice(showTopN).reduce((sum, c) => sum + c.marketShare, 0)
  
  if (othersShare > 0) {
    topCompanies.push({
      company: 'Others',
      marketShare: othersShare,
      color: '#94a3b8' // Gray color for Others
    })
  }
  
  return topCompanies
}

/**
 * Get top companies by market share
 */
export async function getTopCompanies(limit: number = 5): Promise<CompanyData[]> {
  const allCompanies = await generateCompetitiveData()
  return allCompanies
    .filter(c => c.name !== 'Others')
    .sort((a, b) => b.marketShare - a.marketShare)
    .slice(0, limit)
}

/**
 * Calculate market concentration (HHI - Herfindahl-Hirschman Index)
 */
export function calculateMarketConcentration(): { hhi: number; concentration: string } {
  const shares = Object.values(marketShares)
  const hhi = shares.reduce((sum, share) => sum + Math.pow(share, 2), 0)
  
  let concentration = 'Competitive'
  if (hhi < 1500) {
    concentration = 'Competitive'
  } else if (hhi < 2500) {
    concentration = 'Moderately Concentrated'
  } else {
    concentration = 'Highly Concentrated'
  }
  
  return { hhi: Math.round(hhi), concentration }
}

/**
 * Get company comparison data for competitive dashboard
 * Now includes propositions with parent/child header structure
 */
export async function getCompanyComparison(): Promise<{
  headers: string[];
  rows: { 
    label: string; 
    values: (string | number)[]; 
    section?: string; // Parent section header
    isProposition?: boolean; // Flag for proposition rows
  }[];
  sections?: string[]; // List of section headers
}> {
  const companies = (await generateCompetitiveData()).slice(0, 10) // Top 10 companies
  
  const headers = companies.map(c => c.name)
  
  // Find maximum number of propositions across all companies
  const maxPropositions = Math.max(
    ...companies.map(c => c.propositions?.length || 0),
    3 // Default to 3 if no propositions
  )
  
  const rows: { 
    label: string; 
    values: (string | number)[]; 
    section?: string;
    isProposition?: boolean;
  }[] = [
    {
      label: "Headquarters",
      values: companies.map(c => c.headquarters),
      section: "COMPANY INFORMATION"
    },
    {
      label: "Key Management (CEO)",
      values: companies.map(c => c.ceo),
      section: "COMPANY INFORMATION"
    },
    {
      label: "Year of Establishment",
      values: companies.map(c => c.yearEstablished || 'N/A'),
      section: "COMPANY INFORMATION"
    },
    {
      label: "Product/Service Portfolio",
      values: companies.map(c => c.portfolio),
      section: "PRODUCT & SERVICES"
    },
    {
      label: "Strategies/Recent Developments",
      values: companies.map(c => c.strategies.join(', ')),
      section: "STRATEGY & DEVELOPMENT"
    },
    {
      label: "Regional Strength",
      values: companies.map(c => c.regionalStrength),
      section: "MARKET PRESENCE"
    },
    {
      label: "Overall Revenue (INR Cr)",
      values: companies.map(c => c.overallRevenue.toLocaleString()),
      section: "FINANCIAL METRICS"
    },
    {
      label: "Segmental Revenue (INR Cr), 2024",
      values: companies.map(c => c.segmentalRevenue.toLocaleString()),
      section: "FINANCIAL METRICS"
    },
    {
      label: "Market Share (%)",
      values: companies.map(c => c.marketShare.toFixed(1) + '%'),
      section: "FINANCIAL METRICS"
    }
  ]
  
  // Add proposition rows dynamically
  if (maxPropositions > 0) {
    for (let i = 0; i < maxPropositions; i++) {
      const propIndex = i + 1
      
      // Proposition Title row
      rows.push({
        label: `Proposition ${propIndex} - Title`,
        values: companies.map(c => {
          const prop = c.propositions?.[i]
          return prop?.title || 'N/A'
        }),
        section: "VALUE PROPOSITIONS",
        isProposition: true
      })
      
      // Proposition Description row
      rows.push({
        label: `Proposition ${propIndex} - Description`,
        values: companies.map(c => {
          const prop = c.propositions?.[i]
          return prop?.description || 'N/A'
        }),
        section: "VALUE PROPOSITIONS",
        isProposition: true
      })
      
      // Proposition Category row
      rows.push({
        label: `Proposition ${propIndex} - Category`,
        values: companies.map(c => {
          const prop = c.propositions?.[i]
          return prop?.category || 'N/A'
        }),
        section: "VALUE PROPOSITIONS",
        isProposition: true
      })
    }
  }
  
  // Extract unique sections
  const sections = Array.from(new Set(rows.map(r => r.section).filter(Boolean))) as string[]
  
  return { headers, rows, sections }
}
