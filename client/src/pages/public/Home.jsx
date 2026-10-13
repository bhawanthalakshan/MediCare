import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Search, Calendar, Shield, Users, ArrowRight, HeartPulse, CheckCircle2, Clock, Globe, Sparkles } from 'lucide-react';
import api from '../../services/api';
import DoctorCard from '../../components/DoctorCard';
import LoadingSpinner from '../../components/LoadingSpinner';

const Home = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [specializations, setSpecializations] = useState([]);
  const [featuredDoctors, setFeaturedDoctors] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHomeData = async () => {
      try {
        const [specRes, docRes] = await Promise.all([
          api.get('/specializations'),
          api.get('/doctors')
        ]);
        if (specRes.data.success) setSpecializations(specRes.data.data.slice(0, 6));
        if (docRes.data.success) setFeaturedDoctors(docRes.data.data.slice(0, 3));
      } catch (err) {
        console.error('Error loading home data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchHomeData();
  }, []);

  return (
    <div>
      {/* ── Healthcare Hero Section ────────────────────────── */}
      <section style={{ backgroundColor: '#FFFFFF', borderBottom: '1px solid var(--color-border)', padding: '3.5rem 0 4rem', position: 'relative', overflow: 'hidden' }}>
        <div className="container" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '2.5rem', alignItems: 'center' }}>
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', backgroundColor: '#F0FDFA', border: '1px solid #CCFBF1', color: 'var(--color-primary)', fontWeight: '600', padding: '0.4rem 0.95rem', borderRadius: '9999px', fontSize: '0.825rem', marginBottom: '1.5rem' }}>
              <HeartPulse size={16} />
              <span>Online Medical Appointment Platform</span>
            </div>

            <h1 style={{ fontSize: '2.75rem', fontWeight: '800', color: 'var(--color-navy)', lineHeight: '1.2', marginBottom: '1.25rem', letterSpacing: '-0.025em' }}>
              {t('home.heroTitle')}
            </h1>

            <p style={{ fontSize: '1.125rem', color: 'var(--color-text-muted)', lineHeight: '1.65', marginBottom: '2rem', maxWidth: '540px' }}>
              {t('home.heroSubtitle')}
            </p>

            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '2.5rem' }}>
              <Link to="/doctors" className="btn btn-primary btn-lg" style={{ boxShadow: '0 4px 14px rgba(15, 118, 110, 0.25)' }}>
                <Search size={18} /> {t('home.findDoctorBtn')}
              </Link>
              <a href="#how-it-works" className="btn btn-secondary btn-lg">
                {t('home.howItWorksBtn')}
              </a>
            </div>

            {/* Quick Micro-Features */}
            <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', borderTop: '1px solid var(--color-border)', paddingTop: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
                <CheckCircle2 size={16} style={{ color: 'var(--color-primary)' }} />
                <span>Verified Specialists</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
                <CheckCircle2 size={16} style={{ color: 'var(--color-primary)' }} />
                <span>Instant Slot Confirmation</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>
                <CheckCircle2 size={16} style={{ color: 'var(--color-primary)' }} />
                <span>Zero Hidden Fees</span>
              </div>
            </div>
          </div>

          <div style={{ position: 'relative' }}>
            <div style={{ position: 'relative', borderRadius: 'var(--radius-lg)', overflow: 'hidden', boxShadow: '0 20px 40px -15px rgba(15, 23, 42, 0.15)', border: '1px solid var(--color-border)' }}>
              <img
                src="https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&w=800&q=80"
                alt="Healthcare professionals consultation"
                style={{ width: '100%', height: 'auto', display: 'block', objectFit: 'cover' }}
              />
            </div>

            {/* Floating Trust Badge */}
            <div style={{
              position: 'absolute',
              bottom: '-16px',
              left: '16px',
              backgroundColor: '#FFFFFF',
              padding: '0.9rem 1.25rem',
              borderRadius: 'var(--radius-md)',
              boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1)',
              border: '1px solid var(--color-border)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.85rem'
            }}>
              <div style={{ backgroundColor: 'var(--color-success-bg)', color: 'var(--color-success)', padding: '10px', borderRadius: '50%', display: 'flex' }}>
                <CheckCircle2 size={22} />
              </div>
              <div>
                <strong style={{ display: 'block', fontSize: '0.925rem', color: 'var(--color-navy)' }}>100% Real-Time Slots</strong>
                <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>Direct specialist scheduling</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Trust & Feature Pillars ────────────────────────── */}
      <section style={{ backgroundColor: '#F8FAFC', borderBottom: '1px solid var(--color-border)', padding: '2.5rem 0' }}>
        <div className="container">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.85rem' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: '#F0FDFA', color: 'var(--color-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Shield size={20} />
              </div>
              <div>
                <strong style={{ display: 'block', fontSize: '0.925rem', color: 'var(--color-navy)', marginBottom: '0.2rem' }}>Verified Doctors</strong>
                <span style={{ fontSize: '0.825rem', color: 'var(--color-text-muted)', lineHeight: '1.4', display: 'block' }}>All specialists undergo clinical background validation</span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.85rem' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: '#F0FDFA', color: 'var(--color-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Clock size={20} />
              </div>
              <div>
                <strong style={{ display: 'block', fontSize: '0.925rem', color: 'var(--color-navy)', marginBottom: '0.2rem' }}>Instant Confirmation</strong>
                <span style={{ fontSize: '0.825rem', color: 'var(--color-text-muted)', lineHeight: '1.4', display: 'block' }}>Live schedule matching with automated booking status</span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.85rem' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: '#F0FDFA', color: 'var(--color-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Users size={20} />
              </div>
              <div>
                <strong style={{ display: 'block', fontSize: '0.925rem', color: 'var(--color-navy)', marginBottom: '0.2rem' }}>Dedicated Care</strong>
                <span style={{ fontSize: '0.825rem', color: 'var(--color-text-muted)', lineHeight: '1.4', display: 'block' }}>Personal patient dashboard to track medical appointments</span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.85rem' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: '#F0FDFA', color: 'var(--color-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Globe size={20} />
              </div>
              <div>
                <strong style={{ display: 'block', fontSize: '0.925rem', color: 'var(--color-navy)', marginBottom: '0.2rem' }}>Trilingual Access</strong>
                <span style={{ fontSize: '0.825rem', color: 'var(--color-text-muted)', lineHeight: '1.4', display: 'block' }}>Complete support in English, Sinhala, and Tamil</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── How It Works Section ────────────────────────── */}
      <section id="how-it-works" className="container" style={{ padding: '5rem 0' }}>
        <div style={{ textAlign: 'center', marginBottom: '3.5rem', maxWidth: '580px', margin: '0 auto 3.5rem' }}>
          <span style={{ fontSize: '0.8rem', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--color-primary)', display: 'block', marginBottom: '0.5rem' }}>Simple Process</span>
          <h2 style={{ fontSize: '2rem', fontWeight: '800', color: 'var(--color-navy)', marginBottom: '0.75rem', letterSpacing: '-0.02em' }}>
            {t('home.howItWorksTitle')}
          </h2>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '1rem', lineHeight: '1.6' }}>Three seamless steps to schedule your medical appointment with licensed consultants.</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '2rem' }}>
          <div className="card" style={{ padding: '2.25rem 1.75rem', position: 'relative' }}>
            <div style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', fontSize: '2rem', fontWeight: '900', color: '#E2E8F0', lineHeight: 1 }}>01</div>
            <div style={{ width: '56px', height: '56px', borderRadius: '12px', backgroundColor: 'var(--color-navy-light)', color: 'var(--color-navy)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.5rem' }}>
              <Search size={26} />
            </div>
            <h3 style={{ fontSize: '1.2rem', fontWeight: '700', marginBottom: '0.5rem', color: 'var(--color-navy)' }}>{t('home.step1Title')}</h3>
            <p style={{ fontSize: '0.925rem', color: 'var(--color-text-muted)', lineHeight: '1.55' }}>{t('home.step1Desc')}</p>
          </div>

          <div className="card" style={{ padding: '2.25rem 1.75rem', position: 'relative' }}>
            <div style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', fontSize: '2rem', fontWeight: '900', color: '#E2E8F0', lineHeight: 1 }}>02</div>
            <div style={{ width: '56px', height: '56px', borderRadius: '12px', backgroundColor: 'var(--color-primary-light)', color: 'var(--color-primary)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.5rem' }}>
              <Calendar size={26} />
            </div>
            <h3 style={{ fontSize: '1.2rem', fontWeight: '700', marginBottom: '0.5rem', color: 'var(--color-navy)' }}>{t('home.step2Title')}</h3>
            <p style={{ fontSize: '0.925rem', color: 'var(--color-text-muted)', lineHeight: '1.55' }}>{t('home.step2Desc')}</p>
          </div>

          <div className="card" style={{ padding: '2.25rem 1.75rem', position: 'relative' }}>
            <div style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', fontSize: '2rem', fontWeight: '900', color: '#E2E8F0', lineHeight: 1 }}>03</div>
            <div style={{ width: '56px', height: '56px', borderRadius: '12px', backgroundColor: 'var(--color-success-bg)', color: 'var(--color-success)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.5rem' }}>
              <Shield size={26} />
            </div>
            <h3 style={{ fontSize: '1.2rem', fontWeight: '700', marginBottom: '0.5rem', color: 'var(--color-navy)' }}>{t('home.step3Title')}</h3>
            <p style={{ fontSize: '0.925rem', color: 'var(--color-text-muted)', lineHeight: '1.55' }}>{t('home.step3Desc')}</p>
          </div>
        </div>
      </section>

      {/* ── Specializations Preview ────────────────────────── */}
      <section style={{ backgroundColor: '#FFFFFF', padding: '4.5rem 0', borderTop: '1px solid var(--color-border)', borderBottom: '1px solid var(--color-border)' }}>
        <div className="container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '2.5rem', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <span style={{ fontSize: '0.8rem', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--color-primary)', display: 'block', marginBottom: '0.35rem' }}>Clinical Departments</span>
              <h2 style={{ fontSize: '1.85rem', fontWeight: '800', color: 'var(--color-navy)', letterSpacing: '-0.02em' }}>{t('home.specializationsTitle')}</h2>
              <p style={{ color: 'var(--color-text-muted)', fontSize: '0.95rem' }}>Explore qualified medical departments and specialties</p>
            </div>
            <Link to="/doctors" className="btn btn-secondary btn-sm" style={{ fontWeight: '600', gap: '0.4rem' }}>
              View All Specialties <ArrowRight size={15} />
            </Link>
          </div>

          {loading ? (
            <LoadingSpinner />
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.25rem' }}>
              {specializations.map((s) => (
                <div
                  key={s._id}
                  className="card"
                  onClick={() => navigate(`/doctors?specialization=${s._id}`)}
                  style={{
                    cursor: 'pointer',
                    transition: 'all var(--transition-fast)',
                    border: '1px solid var(--color-border)'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = 'var(--color-primary)';
                    e.currentTarget.style.transform = 'translateY(-3px)';
                    e.currentTarget.style.boxShadow = 'var(--shadow-md)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = 'var(--color-border)';
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                    <h4 style={{ fontSize: '1.05rem', fontWeight: '700', color: 'var(--color-navy)' }}>{s.name}</h4>
                    <span style={{ color: 'var(--color-primary)', display: 'flex' }}><ArrowRight size={16} /></span>
                  </div>
                  <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', lineHeight: '1.5', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {s.description || 'Specialized consultations and diagnostics.'}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ── Featured Doctors Section ────────────────────────── */}
      <section className="container" style={{ padding: '5rem 0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '2.5rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <span style={{ fontSize: '0.8rem', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--color-primary)', display: 'block', marginBottom: '0.35rem' }}>Verified Consultants</span>
            <h2 style={{ fontSize: '1.85rem', fontWeight: '800', color: 'var(--color-navy)', letterSpacing: '-0.02em' }}>Featured Medical Specialists</h2>
            <p style={{ color: 'var(--color-text-muted)', fontSize: '0.95rem' }}>Top rated consultants available for direct appointment booking</p>
          </div>
          <Link to="/doctors" className="btn btn-secondary btn-sm" style={{ fontWeight: '600', gap: '0.4rem' }}>
            Browse All Doctors <ArrowRight size={15} />
          </Link>
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : (
          <div className="doctor-grid">
            {featuredDoctors.map((doc) => (
              <DoctorCard key={doc._id} doctor={doc} />
            ))}
          </div>
        )}
      </section>

      {/* ── Ready to Schedule CTA ────────────────────────── */}
      <section style={{ backgroundColor: 'var(--color-navy)', color: '#FFFFFF', padding: '4.5rem 0', borderTop: '1px solid #1E293B' }}>
        <div className="container" style={{ textAlign: 'center', maxWidth: '640px', margin: '0 auto' }}>
          <h2 style={{ fontSize: '2.25rem', fontWeight: '800', color: '#FFFFFF', marginBottom: '1rem', letterSpacing: '-0.025em' }}>
            Ready to schedule your appointment?
          </h2>
          <p style={{ fontSize: '1.05rem', color: '#94A3B8', lineHeight: '1.6', marginBottom: '2rem' }}>
            Connect directly with verified specialists across Sri Lanka. Instant confirmation, real-time slots, and no waiting queues.
          </p>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/doctors" className="btn btn-primary btn-lg" style={{ backgroundColor: 'var(--color-primary)' }}>
              <Search size={18} /> Find a Doctor
            </Link>
            <Link to="/register" className="btn btn-secondary btn-lg" style={{ backgroundColor: '#1E293B', color: '#FFFFFF', borderColor: '#334155' }}>
              Create Patient Account
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
