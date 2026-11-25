import Link from 'next/link';
import {
  ArrowDown, ArrowUpRight, BookOpen, BriefcaseBusiness, Camera, Clapperboard,
  Compass, Dumbbell, Flower2, Landmark, Leaf, Lightbulb, Palette, Rocket,
  Sparkles, WalletCards, Utensils,
} from 'lucide-react';
import { PublicHeader } from '@/components/ui';

const topics = [
  { title: 'Travel & trip planning', group: 'Explore', icon: Compass, description: 'Find memorable places, plan a smooth itinerary, and make the most of every day away.', ideas: ['Weekend city guides', 'Budget-friendly itineraries', 'Packing lists'] },
  { title: 'Fitness & healthy habits', group: 'Wellbeing', icon: Dumbbell, description: 'Build a routine that fits real life, from beginner movement to everyday healthy habits.', ideas: ['At-home workout plans', 'Simple habit trackers', 'Rest and recovery'] },
  { title: 'Technology & AI', group: 'Ideas', icon: Lightbulb, description: 'Make sense of new technology and discover practical ways to use digital tools.', ideas: ['AI for beginners', 'Everyday tech explainers', 'Future trends'] },
  { title: 'Food & cooking', group: 'Everyday life', icon: Utensils, description: 'Get inspired in the kitchen with approachable recipes, techniques, and food stories.', ideas: ['Quick weeknight meals', 'Cooking basics', 'Recipes from around the world'] },
  { title: 'Movies, music & gaming', group: 'Culture', icon: Clapperboard, description: 'Explore the stories, sounds, and games that bring people together.', ideas: ['Film and album lists', 'Game recommendations', 'Behind-the-scenes stories'] },
  { title: 'Fashion & personal style', group: 'Creativity', icon: Palette, description: 'Discover style ideas, learn about fashion, and put together a wardrobe that feels like you.', ideas: ['Outfit inspiration', 'Style through the decades', 'Make the most of your wardrobe'] },
  { title: 'Photography', group: 'Creativity', icon: Camera, description: 'Learn to see and capture great moments with a camera or the phone in your pocket.', ideas: ['Photo composition tips', 'Portrait prompts', 'A one-week photo challenge'] },
  { title: 'Personal finance', group: 'Everyday life', icon: WalletCards, description: 'Get more confident with money through clear, practical guides to everyday finances.', ideas: ['Beginner budgeting', 'Saving goals', 'Understanding money basics'] },
  { title: 'Nature & wildlife', group: 'Explore', icon: Leaf, description: 'Meet the plants, animals, and ecosystems that make our planet extraordinary.', ideas: ['Backyard wildlife guides', 'Nature walks', 'Habitats and conservation'] },
  { title: 'History & culture', group: 'Culture', icon: Landmark, description: 'Travel through time and discover the people, places, and traditions that shape our world.', ideas: ['Moments that changed history', 'Cultural traditions', 'Stories behind landmarks'] },
  { title: 'Small business ideas', group: 'Ideas', icon: BriefcaseBusiness, description: 'Explore thoughtful ways to turn a useful skill or creative idea into a small business.', ideas: ['Business idea starters', 'First steps for a side project', 'Finding your audience'] },
  { title: 'Personal portfolio', group: 'Creativity', icon: BookOpen, description: 'Showcase your work and tell your story with a portfolio that feels clear and personal.', ideas: ['Portfolio page outline', 'Project case studies', 'About-me writing prompts'] },
  { title: 'Local places & events', group: 'Explore', icon: Compass, description: 'Find fresh ways to connect with your community, from hidden gems to what is on nearby.', ideas: ['Neighborhood guides', 'Community event ideas', 'Local day-out plans'] },
  { title: 'Mental wellness', group: 'Wellbeing', icon: Flower2, description: 'Make space for reflection, calm, and supportive everyday practices for your wellbeing.', ideas: ['Mindful pauses', 'Journaling prompts', 'Building a gentle routine'] },
  { title: 'Science & space', group: 'Ideas', icon: Rocket, description: 'Ask big questions about the universe and discover the science behind everyday wonders.', ideas: ['Space exploration', 'Science explainers', 'Amazing facts about the universe'] },
];

export default function Home() {
  return <>
    <PublicHeader />
    <main>
      <section className="landing-hero">
        <div>
          <div className="pill"><span /> A space for your next chapter</div>
          <h1>Big ambitions.<br />Small steps.<br /><em>Endless possibilities.</em></h1>
          <p>Make room for what&apos;s next. Discover courses, connect with your teachers, and build knowledge that stays with you.</p>
          <div className="hero-actions"><Link href="/courses" className="button">Find your next course <ArrowUpRight size={19} /></Link><Link href="/register" className="secondary-link">Join EduLearn <ArrowUpRight size={17} /></Link></div>
          <div className="hero-note"><Sparkles size={17} /> Your curiosity can take you anywhere.</div>
          <a className="topic-scroll-link" href="#topics">Explore all 15 topics <ArrowDown size={15} /></a>
        </div>
        <div className="landing-visual" aria-hidden="true"><div className="visual-top"><span className="visual-label">THE LEARNING EDIT</span><Sparkles size={27} /></div><div className="visual-orbit" /><div className="book book-one"><span>STAY<br />CURIOUS.</span><BookOpen size={42} /></div><div className="book book-two"><Palette size={36} /><span>Make it<br /><i>happen.</i></span></div><div className="visual-sticker"><ArrowUpRight size={40} /></div><div className="floating-note"><span className="check-circle">✓</span><div>A little progress, every day.<small>That&apos;s how great things begin.</small></div></div><span className="visual-bottom">LEARN SOMETHING. CHANGE SOMETHING.</span></div>
      </section>

      <section className="topic-explorer" id="topics">
        <div className="topic-heading">
          <span className="eyebrow">A LITTLE BIT OF EVERYTHING</span>
          <h2>What are you curious about?</h2>
          <p>Pick a topic to explore. Each one is a starting point for guides, ideas, and things to try.</p>
        </div>
        <div className="topic-grid">
          {topics.map(({ title, group, icon: Icon, description, ideas }, index) => <article className="topic-card" key={title}>
            <div className="topic-card-top"><span className="topic-icon"><Icon size={21} strokeWidth={1.7} /></span><span className="topic-number">{String(index + 1).padStart(2, '0')}</span></div>
            <span className="topic-group">{group}</span>
            <h3>{title}</h3>
            <p>{description}</p>
            <ul>{ideas.map((idea) => <li key={idea}>{idea}</li>)}</ul>
          </article>)}
        </div>
      </section>

      <section className="landing-values"><div className="section-intro"><span className="eyebrow">BUILT AROUND YOU</span><h2>A better place to learn.</h2><p>Less friction between where you are and where you want to be.</p></div><div className="value-grid">{[[BookOpen, 'Find your focus', 'Explore published courses by subject and find your next learning opportunity.'], [Palette, 'Follow your curiosity', 'From creative projects to practical skills, there is always something new to discover.'], [Flower2, 'Learn at your pace', 'Take small steps, try new ideas, and build knowledge that stays with you.']].map(([Icon, title, text]) => { const I = Icon as typeof BookOpen; return <article key={String(title)}><I size={26} /><h3>{String(title)}</h3><p>{String(text)}</p></article>; })}</div></section>
      <section className="landing-cta"><div><span className="eyebrow">YOUR NEXT CHAPTER STARTS HERE</span><h2>Let curiosity lead the way.</h2></div><Link href="/register" className="button">Create your free account <ArrowUpRight size={19} /></Link></section>
    </main>
    <footer className="public-footer"><span>© {new Date().getFullYear()} EduLearn</span><span>Made for curious minds.</span><Link href="/about">About EduLearn</Link></footer>
  </>;
}
