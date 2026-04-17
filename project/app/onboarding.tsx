import { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  ScrollView,
  NativeSyntheticEvent,
  NativeScrollEvent,
  StatusBar,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Colors } from '@/constants/colors';
import Svg, {
  Path,
  Circle,
  Rect,
  Ellipse,
  G,
  Defs,
  RadialGradient,
  LinearGradient,
  Stop,
  Line,
} from 'react-native-svg';

const { width, height } = Dimensions.get('window');

// ── Slide 1 Illustration: Shopping bag ──────────────────────────────────────
const SlideOneIllustration = () => (
  <Svg width={width * 0.75} height={width * 0.75} viewBox="0 0 300 300">
    <Defs>
      <RadialGradient id="bgGlow1" cx="50%" cy="50%" r="50%">
        <Stop offset="0%" stopColor="#FF7A8A" stopOpacity="0.18" />
        <Stop offset="100%" stopColor="#FF7A8A" stopOpacity="0" />
      </RadialGradient>
      <LinearGradient id="bagGrad" x1="0" y1="0" x2="1" y2="1">
        <Stop offset="0%" stopColor="#FFB3BC" />
        <Stop offset="100%" stopColor="#FF7A8A" />
      </LinearGradient>
      <LinearGradient id="bagTop" x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0%" stopColor="#FF5A6E" />
        <Stop offset="100%" stopColor="#FF7A8A" />
      </LinearGradient>
    </Defs>
    <Circle cx="150" cy="150" r="130" fill="url(#bgGlow1)" />
    <Rect x="80" y="120" width="140" height="120" rx="18" fill="url(#bagGrad)" />
    <Rect x="80" y="120" width="140" height="42" rx="18" fill="url(#bagTop)" />
    <Path
      d="M112 120 Q112 78 150 78 Q188 78 188 120"
      stroke="#FF7A8A"
      strokeWidth="11"
      strokeLinecap="round"
      fill="none"
    />
    <Path
      d="M112 120 Q112 78 150 78 Q188 78 188 120"
      stroke="#FFF9F9"
      strokeWidth="5"
      strokeLinecap="round"
      fill="none"
      opacity="0.4"
    />
    <Rect x="96" y="136" width="38" height="8" rx="4" fill="white" opacity="0.25" />
    <Rect x="132" y="167" width="36" height="26" rx="6" fill="white" opacity="0.2" />
    <Line x1="150" y1="167" x2="150" y2="160" stroke="white" strokeWidth="2" opacity="0.45" />
    <Circle cx="150" cy="158" r="3" fill="white" opacity="0.45" />
    <G opacity="0.95">
      <Path d="M58 82 L61 72 L64 82 L74 85 L64 88 L61 98 L58 88 L48 85 Z" fill="#FFC3B5" />
      <Path d="M232 58 L234 51 L236 58 L243 60 L236 62 L234 69 L232 62 L225 60 Z" fill="#FFC3B5" />
      <Path d="M242 172 L244 167 L246 172 L251 174 L246 176 L244 181 L242 176 L237 174 Z" fill="#FF7A8A" opacity="0.7" />
      <Circle cx="66" cy="182" r="4.5" fill="#FFC3B5" opacity="0.85" />
      <Circle cx="242" cy="112" r="3.5" fill="#FFB3BC" opacity="0.8" />
      <Circle cx="53" cy="143" r="3" fill="#FF7A8A" opacity="0.5" />
      <Circle cx="248" cy="145" r="2.5" fill="#FFC3B5" opacity="0.6" />
    </G>
    {[0, 1, 2, 3, 4].map((i) => (
      <Circle key={i} cx={90 + i * 25} cy={228} r="3" fill="#FF7A8A" opacity="0.2" />
    ))}
  </Svg>
);

// ── Slide 2 Illustration: Phone face scan ────────────────────────────────────
const SlideTwoIllustration = () => (
  <Svg width={width * 0.75} height={width * 0.75} viewBox="0 0 300 300">
    <Defs>
      <RadialGradient id="bgGlow2" cx="50%" cy="50%" r="50%">
        <Stop offset="0%" stopColor="#FF7A8A" stopOpacity="0.15" />
        <Stop offset="100%" stopColor="#FF7A8A" stopOpacity="0" />
      </RadialGradient>
      <LinearGradient id="phoneGrad" x1="0" y1="0" x2="1" y2="1">
        <Stop offset="0%" stopColor="#FFF0F2" />
        <Stop offset="100%" stopColor="#FFE4E8" />
      </LinearGradient>
    </Defs>
    <Circle cx="150" cy="150" r="130" fill="url(#bgGlow2)" />
    <Rect x="88" y="68" width="124" height="174" rx="22" fill="#2B2B2B" />
    <Rect x="92" y="72" width="116" height="166" rx="19" fill="url(#phoneGrad)" />
    <Rect x="128" y="72" width="44" height="15" rx="7.5" fill="#2B2B2B" />
    <Circle cx="150" cy="79.5" r="4" fill="#3D3D3D" />
    <Ellipse cx="150" cy="156" rx="37" ry="43" stroke="#FF7A8A" strokeWidth="2" fill="none" strokeDasharray="5 3" />
    <Line x1="111" y1="147" x2="189" y2="147" stroke="#FF7A8A" strokeWidth="1.5" opacity="0.55" />
    <Path d="M111 122 L111 110 L123 110" stroke="#FF7A8A" strokeWidth="3" strokeLinecap="round" fill="none" />
    <Path d="M189 122 L189 110 L177 110" stroke="#FF7A8A" strokeWidth="3" strokeLinecap="round" fill="none" />
    <Path d="M111 190 L111 202 L123 202" stroke="#FF7A8A" strokeWidth="3" strokeLinecap="round" fill="none" />
    <Path d="M189 190 L189 202 L177 202" stroke="#FF7A8A" strokeWidth="3" strokeLinecap="round" fill="none" />
    <Circle cx="137" cy="149" r="4.5" fill="#FF7A8A" opacity="0.75" />
    <Circle cx="163" cy="149" r="4.5" fill="#FF7A8A" opacity="0.75" />
    <Path d="M137 169 Q150 180 163 169" stroke="#FF7A8A" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity="0.75" />
    <Circle cx="58" cy="128" r="5.5" fill="#FFC3B5" opacity="0.55" />
    <Circle cx="48" cy="153" r="4" fill="#FFC3B5" opacity="0.4" />
    <Circle cx="242" cy="128" r="5.5" fill="#FFC3B5" opacity="0.55" />
    <Circle cx="252" cy="153" r="4" fill="#FFC3B5" opacity="0.4" />
    <Rect x="100" y="224" width="100" height="6" rx="3" fill="#FFE4E8" />
    <Rect x="100" y="224" width="60" height="6" rx="3" fill="#FF7A8A" opacity="0.85" />
    <Path d="M60 82 L62 76 L64 82 L70 84 L64 86 L62 92 L60 86 L54 84 Z" fill="#FFC3B5" opacity="0.9" />
    <Path d="M234 198 L236 193 L238 198 L244 200 L238 202 L236 207 L234 202 L228 200 Z" fill="#FFC3B5" opacity="0.9" />
    <Circle cx="242" cy="90" r="4" fill="#FF7A8A" opacity="0.5" />
    <Circle cx="57" cy="212" r="3" fill="#FFC3B5" opacity="0.55" />
  </Svg>
);

// ── Slide 3 Illustration: Product cards ──────────────────────────────────────
const SlideThreeIllustration = () => (
  <Svg width={width * 0.75} height={width * 0.75} viewBox="0 0 300 300">
    <Defs>
      <RadialGradient id="bgGlow3" cx="50%" cy="50%" r="50%">
        <Stop offset="0%" stopColor="#FF7A8A" stopOpacity="0.18" />
        <Stop offset="100%" stopColor="#FF7A8A" stopOpacity="0" />
      </RadialGradient>
      <LinearGradient id="cardFront" x1="0" y1="0" x2="1" y2="1">
        <Stop offset="0%" stopColor="#FF7A8A" />
        <Stop offset="100%" stopColor="#FF5A6E" />
      </LinearGradient>
      <LinearGradient id="cardImg" x1="0" y1="0" x2="1" y2="1">
        <Stop offset="0%" stopColor="#FFC3B5" />
        <Stop offset="100%" stopColor="#FFB3BC" />
      </LinearGradient>
      <LinearGradient id="cardMini" x1="0" y1="0" x2="1" y2="1">
        <Stop offset="0%" stopColor="#FFC3B5" />
        <Stop offset="100%" stopColor="#FF7A8A" />
      </LinearGradient>
    </Defs>
    <Circle cx="150" cy="150" r="130" fill="url(#bgGlow3)" />
    <Rect x="115" y="82" width="108" height="138" rx="16" fill="#FFE4E8" opacity="0.7" transform="rotate(-8 169 151)" />
    <Rect x="115" y="82" width="108" height="138" rx="16" fill="#FFD0D7" opacity="0.85" transform="rotate(4 131 151)" />
    <Rect x="78" y="88" width="118" height="148" rx="16" fill="white" />
    <Rect x="86" y="96" width="102" height="76" rx="10" fill="url(#cardImg)" />
    <Path d="M137 135 L137 118 Q137 113 142 113 L150 113 Q152 113 153 115 L156 118 L162 118 Q164 118 164 120 L164 135 Q164 137 162 137 L139 137 Q137 137 137 135 Z" fill="white" opacity="0.75" />
    <Rect x="86" y="181" width="72" height="8" rx="4" fill="#F2E6E8" />
    <Rect x="86" y="195" width="52" height="6" rx="3" fill="#F2E6E8" />
    <Rect x="154" y="191" width="34" height="20" rx="8" fill="url(#cardFront)" />
    <Rect x="158" y="197" width="26" height="5" rx="2.5" fill="white" opacity="0.65" />
    <Path d="M154 104 Q150 99 146 104 Q142 109 150 116 Q158 109 154 104 Z" fill="white" opacity="0.9" />
    <Path d="M86 212 L88 207 L90 212 L95 213 L90 215 L88 220 L86 215 L81 213 Z" fill="#FF7A8A" opacity="0.85" />
    <Rect x="210" y="108" width="46" height="58" rx="12" fill="url(#cardMini)" opacity="0.9" />
    <Rect x="215" y="113" width="36" height="28" rx="7" fill="white" opacity="0.2" />
    <Rect x="215" y="147" width="24" height="5" rx="2.5" fill="white" opacity="0.35" />
    <Rect x="215" y="156" width="16" height="4" rx="2" fill="white" opacity="0.25" />
    <Path d="M233 78 L235 72 L237 78 L243 80 L237 82 L235 88 L233 82 L227 80 Z" fill="#FFC3B5" opacity="0.9" />
    <Circle cx="244" cy="178" r="5" fill="#FFB3BC" opacity="0.7" />
    <Circle cx="60" cy="100" r="4.5" fill="#FFC3B5" opacity="0.65" />
    <Circle cx="58" cy="202" r="3" fill="#FF7A8A" opacity="0.45" />
  </Svg>
);

// ── Slide data ────────────────────────────────────────────────────────────────

const slides = [
  {
    id: 1,
    label: '01 / 03',
    title: 'Welcome to\nMoodMarket',
    description: 'A smarter way to shop — products curated around how you feel, not just what you search.',
    bgTop: '#FFF0F2',
    bgBottom: '#FFF9F9',
    illustration: SlideOneIllustration,
  },
  {
    id: 2,
    label: '02 / 03',
    title: 'Read Your\nMood Instantly',
    description: 'Our AI analyzes your expression in seconds — no questionnaires, no guessing.',
    bgTop: '#FFF5F6',
    bgBottom: '#FFF9F9',
    illustration: SlideTwoIllustration,
  },
  {
    id: 3,
    label: '03 / 03',
    title: 'Shop What\nFeels Right',
    description: 'Receive hyper-personalized picks that resonate with your emotions, every single time.',
    bgTop: '#FFF2F4',
    bgBottom: '#FFF9F9',
    illustration: SlideThreeIllustration,
  },
];

// ── Main Screen ───────────────────────────────────────────────────────────────

export default function OnboardingScreen() {
  const router = useRouter();
  const scrollViewRef = useRef<ScrollView>(null);
  const [currentSlide, setCurrentSlide] = useState(0);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const slideIndex = Math.round(event.nativeEvent.contentOffset.x / width);
    setCurrentSlide(slideIndex);
  };

  const goToNextSlide = () => {
    if (currentSlide < slides.length - 1) {
      scrollViewRef.current?.scrollTo({ x: width * (currentSlide + 1), animated: true });
    } else {
      router.replace('/login');
    }
  };

  const skip = () => router.replace('/login');

  const slide = slides[currentSlide];

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      {/* Scrollable slides */}
      <ScrollView
        ref={scrollViewRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        style={StyleSheet.absoluteFillObject}
      >
        {slides.map((s) => {
          const Illustration = s.illustration;
          return (
            <View key={s.id} style={[styles.slide, { backgroundColor: s.bgTop }]}>
              <View style={styles.labelRow}>
                <View style={styles.labelPill}>
                  <Text style={styles.labelText}>{s.label}</Text>
                </View>
                <TouchableOpacity onPress={skip} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
                  <Text style={styles.skipTopText}>Skip</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.illustrationWrapper}>
                <Illustration />
              </View>
            </View>
          );
        })}
      </ScrollView>

      {/* Fixed bottom panel */}
      <View style={[styles.bottomPanel, { backgroundColor: slide.bgBottom }]}>
        <View style={styles.accentBar} />

        <Text style={styles.slideTitle}>{slides[currentSlide].title}</Text>
        <Text style={styles.slideDescription}>{slides[currentSlide].description}</Text>

        {/* Pagination */}
        <View style={styles.pagination}>
          {slides.map((_, i) => (
            <View
              key={i}
              style={[
                styles.dot,
                currentSlide === i
                  ? styles.dotActive
                  : styles.dotInactive,
              ]}
            />
          ))}
        </View>

        {/* CTA */}
        <TouchableOpacity onPress={goToNextSlide} style={styles.nextButton} activeOpacity={0.85}>
          <Text style={styles.nextText}>
            {currentSlide === slides.length - 1 ? 'Get Started →' : 'Continue →'}
          </Text>
        </TouchableOpacity>

        {currentSlide === slides.length - 1 && (
          <TouchableOpacity onPress={skip} style={styles.signinLink}>
            <Text style={styles.signinText}>
              Already have an account?{' '}
              <Text style={styles.signinBold}>Sign in</Text>
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const BOTTOM_PANEL_HEIGHT = height * 0.42;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF9F9',
  },
  slide: {
    width,
    height,
    paddingTop: 60,
    alignItems: 'center',
  },
  labelRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 28,
    marginBottom: 12,
  },
  labelPill: {
    borderWidth: 1,
    borderColor: '#FF7A8A55',
    backgroundColor: '#FF7A8A12',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  labelText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.4,
    color: '#FF7A8A',
  },
  skipTopText: {
    fontSize: 14,
    color: '#8A8A8A',
    fontWeight: '600',
  },
  illustrationWrapper: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: BOTTOM_PANEL_HEIGHT - 24,
  },

  // Bottom panel
  bottomPanel: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: BOTTOM_PANEL_HEIGHT,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 28,
    paddingTop: 24,
    paddingBottom: 36,
    shadowColor: '#FF7A8A',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 10,
  },
  accentBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#FF7A8A',
    marginBottom: 20,
  },
  slideTitle: {
    fontSize: 30,
    fontWeight: '800',
    color: '#2B2B2B',
    lineHeight: 38,
    letterSpacing: -0.5,
    marginBottom: 10,
  },
  slideDescription: {
    fontSize: 15,
    color: '#8A8A8A',
    lineHeight: 23,
    marginBottom: 22,
  },

  // Dots
  pagination: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 22,
    gap: 6,
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
  dotActive: {
    width: 28,
    backgroundColor: '#FF7A8A',
  },
  dotInactive: {
    width: 8,
    backgroundColor: '#F2E6E8',
  },

  // CTA button
  nextButton: {
    backgroundColor: '#FF7A8A',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#FF7A8A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 14,
    elevation: 6,
  },
  nextText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
  },

  // Sign in
  signinLink: {
    alignItems: 'center',
  },
  signinText: {
    fontSize: 14,
    color: '#8A8A8A',
  },
  signinBold: {
    color: '#FF7A8A',
    fontWeight: '700',
  },
});