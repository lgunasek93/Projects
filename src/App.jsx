import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Hero from './components/Hero';
import DebateSection from './components/DebateSection';
import CharacterIntro from './components/CharacterIntro';
import ScrollySection from './components/ScrollySection';
import Conclusion from './components/Conclusion';

// Visualization Components
import RealVsInflationWage from './visualizations/RealVsInflationWage';
import HoursReductionLollipop from './visualizations/HoursReductionLollipop';
import WageFplRace from './visualizations/WageFplRace';
import BenefitBloomRadial from './visualizations/BenefitBloomRadial';
import BenefitsCliff from './visualizations/BenefitsCliff';
import BenefitCliffScrolly from './visualizations/BenefitCliffScrolly';
import BusinessImpact from './visualizations/BusinessImpact';
import BusinessClosures from './visualizations/BusinessClosures';
import EmployerCostStack from './visualizations/EmployerCostStack';
import PopulationFlow from './visualizations/PopulationFlow';
import StatePovertyMap from './visualizations/StatePovertyMap';
import WagePovertyMap from './visualizations/WagePovertyMap';
import PovertyFactors from './visualizations/PovertyFactors';
import StateEconomicRadar from './visualizations/StateEconomicRadar';
import BrazilTimeline from './visualizations/BrazilTimeline';
import BrazilCrisis from './visualizations/BrazilCrisis';
import BrazilPurchasingPower from './visualizations/BrazilPurchasingPower';
import BrazilPovertyGrid from './visualizations/BrazilPovertyGrid';
import AutomationRisk from './visualizations/AutomationRisk';
import AutomationBubbles from './visualizations/AutomationBubbles';
import WageMarginAnalysis from './visualizations/WageMarginAnalysis';
import WageBridgeSimulator from './visualizations/WageBridgeSimulator';

import './styles/global.css';

gsap.registerPlugin(ScrollTrigger);

// Narrative steps for Debate 1 - Individual (FOR side)
const debate1ForSteps = [
  {
    id: 'intro',
    content: (
      <>
        <h3>Meet Marcus Thompson</h3>
        <p>Marcus is a 28-year-old warehouse worker in Memphis, TN. He's worked at the same distribution center for 4 years.</p>
        <p className="caption">"I work 50 hours a week and still can't afford my own apartment."</p>
      </>
    )
  },
  {
    id: 'nominal-wages',
    content: (
      <>
        <h3>The Nominal Story</h3>
        <p>On paper, the minimum wage has risen over time. From <span className="highlight">$0.25 in 1938</span> to <span className="highlight">$7.25 today</span>.</p>
        <p>That looks like a 29x increase!</p>
        <p className="caption">But this doesn't tell the whole story...</p>
      </>
    )
  },
  {
    id: 'real-wages-peak',
    content: (
      <>
        <h3>The Real Story</h3>
        <p>When we adjust for inflation, the picture changes dramatically.</p>
        <p>The minimum wage reached its <span className="highlight">peak purchasing power in 1968</span> at $15.81 in today's dollars.</p>
        <span className="stat">$15.81</span>
        <p className="caption">That's more than double today's rate!</p>
      </>
    )
  },
  {
    id: 'decline-90s',
    content: (
      <>
        <h3>The Long Decline</h3>
        <p>Through the 1980s and 1990s, inflation steadily eroded the minimum wage's value.</p>
        <p>Even with occasional raises, workers like Marcus were falling behind the cost of living.</p>
      </>
    )
  },
  {
    id: 'stagnation',
    content: (
      <>
        <h3>16 Years of Stagnation</h3>
        <p>The last federal minimum wage increase was in <span className="highlight">2009</span>.</p>
        <p>Since then, inflation has continued while the wage stayed frozen at $7.25.</p>
        <span className="stat">16 years</span>
        <p className="caption">The longest period without an increase since 1938</p>
      </>
    )
  },
  {
    id: 'gap',
    content: (
      <>
        <h3>The Purchasing Power Gap</h3>
        <p>Today's $7.25 has <span className="highlight">54% less purchasing power</span> than the 1968 minimum wage.</p>
        <p>If the 1968 value had kept pace with inflation, Marcus would be earning over $15 per hour today.</p>
        <span className="stat">-54%</span>
        <p className="caption">That's the reality workers face every day.</p>
      </>
    )
  },
];

// Narrative steps for Debate 2 - Family (FOR side) - Part 1: The Race
const debate2ForSteps = [
  {
    id: 'intro',
    content: (
      <>
        <h3>The Rodriguez Family</h3>
        <p>Elena and Carlos both work minimum wage jobs in Phoenix, AZ while raising two children.</p>
        <p className="caption">"We earn just slightly too much for food stamps, but not enough to feed our family comfortably."</p>
      </>
    )
  },
  {
    id: 'correlation',
    content: (
      <>
        <h3>A Hidden Connection</h3>
        <p>Watch what happens when minimum wage rises. The <span className="highlight">Federal Poverty Level follows</span>.</p>
        <p>This isn't coincidence—it's economics. Higher wages → higher prices (CPI) → higher poverty threshold.</p>
        <p className="caption">The bars show MW annual income vs FPL from 1980-1997.</p>
      </>
    )
  },
  {
    id: 'stagnation-begins',
    content: (
      <>
        <h3>Then Wages Froze</h3>
        <p>In 2009, the federal minimum wage was raised to <span className="highlight">$7.25/hour</span>.</p>
        <p>It hasn't changed since. But look at the FPL—it keeps climbing because CPI never stops.</p>
        <span className="stat">$7.25</span>
        <p className="caption">Frozen for 16 years and counting.</p>
      </>
    )
  },
  {
    id: 'divergence',
    content: (
      <>
        <h3>The Great Divergence</h3>
        <p>With wages frozen but inflation continuing, the gap between income and poverty line <span className="highlight">shrinks dramatically</span>.</p>
        <p>In 1980, MW income was 154% of FPL. Today? Just 100%.</p>
      </>
    )
  },
  {
    id: 'implication',
    content: (
      <>
        <h3>What This Means</h3>
        <p>When minimum wage rises, the <span className="highlight">FPL rises too</span>—expanding eligibility for benefit programs.</p>
        <p>More families like the Rodriguez family could qualify for SNAP, Medicaid, and other assistance.</p>
        <p className="caption">Let's explore this mechanism...</p>
      </>
    )
  },
];

// Character data for all debates
const characters = {
  individual: {
    for: {
      name: "Marcus Thompson",
      age: 28,
      role: "Warehouse Worker",
      location: "Memphis, TN",
      image: "👨🏾‍🔧",
      quote: "I work 50 hours a week and still can't afford my own apartment. My paycheck looks bigger than 5 years ago, but it buys less.",
      story: "Marcus has worked at the same distribution center for 4 years. He started at $9/hour and now makes $11.50—but rent has doubled. 'I did everything right. I showed up early, never called in sick, got promoted twice. And I'm still living with my mom at 28.'"
    },
    against: {
      name: "Jennifer Walsh",
      age: 42,
      role: "Shift Manager, Retail",
      location: "Seattle, WA",
      image: "👩🏼‍💼",
      quote: "When Seattle raised minimum wage, my hours got cut from 40 to 28. I make more per hour but less per month.",
      story: "Jennifer managed a clothing store through Seattle's minimum wage increases. 'Corporate sent down new scheduling software. It calculated exactly how few hours they could give us. Three of my best workers quit because they couldn't survive on 25 hours a week, even at $15/hour.'"
    }
  },
  family: {
    for: {
      name: "Elena Rodriguez",
      age: 34,
      role: "Home Health Aide",
      location: "Phoenix, AZ",
      image: "👩🏽‍⚕️",
      quote: "I care for other people's parents for $12 an hour. I can't afford to take my own kids to the doctor.",
      story: "Elena works two jobs—home health aide by day, hotel housekeeper on weekends. Her husband Carlos drives for a delivery app. Together they earn $48,000 but still qualify for reduced school lunches. 'We're not lazy. We work 80 hours between us. The math just doesn't add up.'"
    },
    against: {
      name: "David Chen",
      age: 38,
      role: "Former Benefits Counselor",
      location: "Columbus, OH",
      image: "👨🏻‍💻",
      quote: "I've seen families cry when a $1 raise cost them $400 in benefits. The cliff is real and it's devastating.",
      story: "David spent 8 years helping low-income families navigate government assistance programs. 'The worst day was telling a single mom that her $0.75 raise would disqualify her from childcare subsidies worth $600/month. She had to ask her boss to pay her less. The system is broken.'"
    }
  },
  smallBusiness: {
    for: {
      name: "Dr. Rebecca Okonkwo",
      age: 48,
      role: "Economic Researcher",
      location: "Brookings Institution, D.C.",
      image: "👩🏾‍💼",
      quote: "From 2014 to 2024, we saw 10 million fewer Americans in low-income brackets. That's not a coincidence—it's policy working.",
      story: "Dr. Okonkwo has spent 15 years tracking how minimum wage policies affect low-income populations and small business ecosystems. Her research shows that when wages rise, low-income workers don't just survive—they become consumers who fuel local economies. 'Every dollar in a worker's pocket is a dollar spent at neighborhood businesses.'"
    },
    against: {
      name: "Tony Rosetti",
      age: 63,
      role: "Former Pizzeria Owner",
      location: "Seattle, WA",
      image: "👨🏻‍🦳",
      quote: "After three generations, we had to close our doors. The math just stopped working.",
      story: "Tony's Pizza survived recessions, competition from chains, and a pandemic. But Seattle's rapid wage increases pushed labor costs from 28% to 42% of revenue. 'We couldn't raise prices fast enough without losing customers to Domino's. My grandfather would be heartbroken.'"
    }
  },
  states: {
    for: {
      name: "Dr. Sarah Mitchell",
      age: 45,
      role: "Labor Economist",
      location: "UC Berkeley",
      image: "👩🏼‍🔬",
      quote: "Poverty is a complex phenomenon. Attributing it solely to minimum wage oversimplifies decades of research.",
      story: "Dr. Mitchell has spent 15 years studying state-level minimum wage policies. Her research shows that education levels, healthcare access, housing costs, and regional economic conditions often explain more variance in poverty rates than wage floors alone."
    },
    against: {
      name: "The Data Speaks",
      age: null,
      role: "State-by-State Analysis",
      location: "50 States",
      image: "🗺️",
      quote: "Some states that raised minimum wage saw poverty increase. The correlation isn't as clear as advocates claim.",
      story: "Looking at state-level data reveals surprising patterns. California has a $16 minimum wage but higher poverty than some $7.25 states. Cost of living, migration patterns, and economic structure all complicate the picture."
    }
  },
  brazil: {
    for: {
      name: "João Silva",
      age: 67,
      role: "Retired Factory Worker",
      location: "São Paulo, Brazil",
      image: "👴🏽",
      quote: "The 2000s were Brazil's golden age. When wages rose, everyone prospered—shops, restaurants, all of us.",
      story: "João lived through Brazil's economic transformation. Between 2003-2014, minimum wage increases of over 70% in real terms coincided with 40 million Brazilians rising out of poverty. 'I could finally buy meat every week. My daughter went to university. That was our dream.'"
    },
    against: {
      name: "Maria Santos",
      age: 34,
      role: "Grocery Store Cashier",
      location: "Rio de Janeiro, Brazil",
      image: "👩🏽",
      quote: "My salary went up, but food prices went up faster. I can buy less today than I could in 2019.",
      story: "Maria earns minimum wage at a supermarket chain. During the 2020-2021 crisis, food inflation hit 15% while her wage increased only 4%. 'I used to buy 2 basic food baskets with my paycheck. Now I can barely afford 1.5. The numbers on paper mean nothing when rice costs twice as much.'"
    }
  },
  usa: {
    for: {
      name: "Dr. Michael Torres",
      age: 51,
      role: "Economic Policy Advisor",
      location: "Washington, D.C.",
      image: "👨🏽‍💼",
      quote: "Our models show the economy can absorb a federal minimum of $9.50—a $2.25 increase from today's $7.25.",
      story: "Dr. Torres advises Congress on labor policy. His economic stress models suggest the U.S. has room for gradual minimum wage increases while staying within capacity limits. 'The key is phased implementation. We can raise wages without breaking the system, but we need to respect the economy's absorption capacity.'"
    },
    against: {
      name: "The Automation Equation",
      age: null,
      role: "The Future of Work",
      location: "Silicon Valley & Beyond",
      image: "🤖",
      quote: "Every dollar added to minimum wage accelerates the business case for automation.",
      story: "McDonald's has installed self-order kiosks in 14,000 locations. Amazon's warehouses use 750,000 robots. Walmart is testing fully automated stores. When labor costs rise, the ROI on automation improves. The workers most vulnerable to wage stagnation are also most vulnerable to replacement."
    }
  }
};

// Remaining debates configuration (3-6)
const remainingDebates = [
  {
    id: 'smallBusiness',
    number: 3,
    title: 'Small Business',
    subtitle: 'The Ecosystem Effect',
    forFirst: true, // Debate 3: FOR first, then AGAINST
    forViz: PopulationFlow,
    forTitle: 'The Population Flow',
    forDescription: 'Track how minimum wage increases correlate with fewer Americans in low-income brackets—and their ripple effect through local economies.',
    againstViz: EmployerCostStack,
    againstTitle: 'The Rising Cost of Employment',
    againstDescription: 'As minimum wage rises, employer costs stack up. Taxes, insurance, and benefits all scale with wages.',
  },
  {
    id: 'states',
    number: 4,
    title: 'The States',
    subtitle: 'Poverty Rate Paradox',
    forFirst: false, // Debate 4: AGAINST first, then FOR
    forViz: StateEconomicRadar,
    forTitle: 'The Bigger Picture',
    forDescription: 'Compare how minimum wage, healthcare, housing, and poverty rates changed across states from 2019 to 2020.',
    againstViz: WagePovertyMap,
    againstTitle: 'State by State',
    againstDescription: 'Some states with higher minimum wages still struggle with elevated poverty rates.',
    againstFullWidth: true, // This visualization needs full width for scrollytelling
  },
  {
    id: 'brazil',
    number: 5,
    title: 'Brazil',
    subtitle: 'A Tale of Two Eras',
    forFirst: true, // Debate 5: FOR first, then AGAINST
    forViz: BrazilPovertyGrid,
    forTitle: 'The Golden Age',
    forDescription: 'Watch how Brazil\'s minimum wage policy lifted millions out of poverty between 1995-2005.',
    againstViz: BrazilPurchasingPower,
    againstTitle: 'The Cost of Living Crisis',
    againstDescription: 'When food inflation outpaces wage growth, workers lose purchasing power despite nominal raises.',
  },
  {
    id: 'usa',
    number: 6,
    title: 'USA',
    subtitle: 'The Path Forward',
    forFirst: false, // Debate 6: AGAINST first, then FOR
    forViz: WageBridgeSimulator,
    forTitle: 'Room to Grow',
    forDescription: 'Simulate how much the federal minimum wage could increase while staying within economic capacity limits.',
    againstViz: AutomationBubbles,
    againstTitle: 'The Robot Factor',
    againstDescription: 'Higher labor costs accelerate automation adoption, potentially displacing vulnerable workers.',
  },
];

function App() {
  const containerRef = useRef(null);
  const [debate1Step, setDebate1Step] = useState(0);
  const [debate2Step, setDebate2Step] = useState(0);

  useEffect(() => {
    const ctx = gsap.context(() => {
      ScrollTrigger.defaults({
        toggleActions: "play none none reverse",
        start: "top 80%",
        end: "bottom 20%",
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={containerRef} className="app-container">
      <Hero />
      
      {/* ===== DEBATE 1: INDIVIDUAL - Using ScrollySection ===== */}
      <section className="debate-section bg-light" id="debate-individual">
        <div className="debate-header">
          <div className="debate-header-content">
            <div className="debate-number-container">
              <span className="debate-label">Debate</span>
              <span className="debate-number">1</span>
            </div>
            <div className="debate-title-container">
              <h2 className="debate-title">The Individual</h2>
              <p className="debate-subtitle">Personal Financial Reality</p>
            </div>
          </div>
          <div className="debate-header-decoration">
            <div className="decoration-line decoration-line-for"></div>
            <div className="decoration-line decoration-line-against"></div>
          </div>
        </div>

        {/* FOR Side - Character Intro */}
        <CharacterIntro 
          character={characters.individual.for} 
          side="for"
          debateNumber={1}
        />
        
        {/* FOR Side - Scrollytelling */}
        <ScrollySection 
          steps={debate1ForSteps} 
          side="for"
          onStepChange={setDebate1Step}
        >
          {(currentStep) => <RealVsInflationWage currentStep={currentStep} />}
        </ScrollySection>

        {/* Transition */}
        <div className="perspective-transition">
          <div className="transition-line"></div>
          <span className="transition-text">But consider another perspective...</span>
          <div className="transition-line"></div>
        </div>

        {/* AGAINST Side - Traditional */}
        <CharacterIntro 
          character={characters.individual.against} 
          side="against"
          debateNumber={1}
        />
        <div className="visualization-container against-side">
          <div className="viz-header">
            <span className="viz-label viz-label-against">Counter Evidence</span>
            <h3 className="viz-title">The Weight of Wages</h3>
            <p className="viz-description">Research shows that significant minimum wage increases often lead to reduced working hours for low-wage employees.</p>
          </div>
          <div className="viz-wrapper">
            <HoursReductionLollipop />
          </div>
        </div>
      </section>

      {/* ===== DEBATE 2: FAMILY - AGAINST first, then FOR ===== */}
      <section className="debate-section bg-lighter" id="debate-family">
        <div className="debate-header">
          <div className="debate-header-content">
            <div className="debate-number-container">
              <span className="debate-label">Debate</span>
              <span className="debate-number">2</span>
            </div>
            <div className="debate-title-container">
              <h2 className="debate-title">The Family</h2>
              <p className="debate-subtitle">Benefits & the Poverty Line</p>
            </div>
          </div>
          <div className="debate-header-decoration">
            <div className="decoration-line decoration-line-against"></div>
            <div className="decoration-line decoration-line-for"></div>
          </div>
        </div>

        {/* AGAINST Side - Scrollytelling Benefit Cliff */}
        <CharacterIntro 
          character={characters.family.against} 
          side="against"
          debateNumber={2}
        />
        <BenefitCliffScrolly />

        {/* Transition */}
        <div className="perspective-transition">
          <div className="transition-line"></div>
          <span className="transition-text">But consider another perspective...</span>
          <div className="transition-line"></div>
        </div>

        {/* FOR Side - Character Intro */}
        <CharacterIntro 
          character={characters.family.for} 
          side="for"
          debateNumber={2}
        />
        
        {/* FOR Side - Part 1: Scrollytelling Bar Race */}
        <ScrollySection 
          steps={debate2ForSteps} 
          side="for"
          onStepChange={setDebate2Step}
        >
          {(currentStep) => <WageFplRace currentStep={currentStep} />}
        </ScrollySection>

        {/* FOR Side - Part 2: Interactive Benefit Bloom */}
        <div className="visualization-container for-side">
          <div className="viz-header">
            <span className="viz-label viz-label-for">Interactive Exploration</span>
            <h3 className="viz-title">The Benefit Bloom</h3>
            <p className="viz-description">
              Explore how minimum wage increases ripple through the economy. 
              Adjust the wage slider to see how benefit eligibility thresholds expand as FPL rises.
            </p>
          </div>
          <div className="viz-wrapper viz-wrapper-full">
            <BenefitBloomRadial />
          </div>
        </div>
      </section>

      {/* ===== DEBATES 3-6: Traditional Pattern with alternating order ===== */}
      {remainingDebates.map((debate, index) => (
        <DebateSection key={debate.id} debate={debate} index={index + 2}>
          {debate.forFirst ? (
            <>
              {/* FOR Side First */}
              <CharacterIntro 
                character={characters[debate.id].for} 
                side="for"
                debateNumber={debate.number}
              />
              <div className="visualization-container for-side">
                <div className="viz-header">
                  <span className="viz-label viz-label-for">Supporting Evidence</span>
                  <h3 className="viz-title">{debate.forTitle}</h3>
                  <p className="viz-description">{debate.forDescription}</p>
                </div>
                <div className="viz-wrapper">
                  <debate.forViz />
                </div>
              </div>
              
              {/* Transition */}
              <div className="perspective-transition">
                <div className="transition-line"></div>
                <span className="transition-text">But consider another perspective...</span>
                <div className="transition-line"></div>
              </div>
              
              {/* AGAINST Side Second */}
              <CharacterIntro 
                character={characters[debate.id].against} 
                side="against"
                debateNumber={debate.number}
              />
              {debate.againstFullWidth ? (
                <debate.againstViz />
              ) : (
                <div className="visualization-container against-side">
                  <div className="viz-header">
                    <span className="viz-label viz-label-against">Counter Evidence</span>
                    <h3 className="viz-title">{debate.againstTitle}</h3>
                    <p className="viz-description">{debate.againstDescription}</p>
                  </div>
                  <div className="viz-wrapper">
                    <debate.againstViz />
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              {/* AGAINST Side First */}
              <CharacterIntro 
                character={characters[debate.id].against} 
                side="against"
                debateNumber={debate.number}
              />
              {debate.againstFullWidth ? (
                <debate.againstViz />
              ) : (
                <div className="visualization-container against-side">
                  <div className="viz-header">
                    <span className="viz-label viz-label-against">Counter Evidence</span>
                    <h3 className="viz-title">{debate.againstTitle}</h3>
                    <p className="viz-description">{debate.againstDescription}</p>
                  </div>
                  <div className="viz-wrapper">
                    <debate.againstViz />
                  </div>
                </div>
              )}
              
              {/* Transition */}
              <div className="perspective-transition">
                <div className="transition-line"></div>
                <span className="transition-text">But consider another perspective...</span>
                <div className="transition-line"></div>
              </div>
              
              {/* FOR Side Second */}
              <CharacterIntro 
                character={characters[debate.id].for} 
                side="for"
                debateNumber={debate.number}
              />
              <div className="visualization-container for-side">
                <div className="viz-header">
                  <span className="viz-label viz-label-for">Supporting Evidence</span>
                  <h3 className="viz-title">{debate.forTitle}</h3>
                  <p className="viz-description">{debate.forDescription}</p>
                </div>
                <div className="viz-wrapper">
                  <debate.forViz />
                </div>
              </div>
            </>
          )}
        </DebateSection>
      ))}
      
      <Conclusion />
    </div>
  );
}

export default App;
