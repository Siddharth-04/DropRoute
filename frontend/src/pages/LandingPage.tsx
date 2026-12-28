import { motion } from 'framer-motion'
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronRight,
  Clock3,
  Download,
  FileText,
  Link2,
  LockKeyhole,
  ShieldCheck,
  Zap,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import './App.css'

function LandingPage() {
  const { isAuthenticated, isLoading } = useAuth()

  return (
    <main>
      <nav className="navbar">
        <Link to="/" className="brand">
          <span className="brand-icon">
            <Link2 size={21} />
          </span>
          <span>Drop<span>Route</span></span>
        </Link>

        <div className="nav-links">
          <a href="#features">Features</a>
          <a href="#how-it-works">How it works</a>
          <a href="#security">Security</a>
        </div>

        <div className="nav-actions">
          {!isLoading && (
            isAuthenticated ? (
              <Link to="/dashboard" className="nav-cta">
                Go to Dashboard <ArrowUpRight size={16} />
              </Link>
            ) : (
              <>
                <Link to="/login" className="login-link">
                  Log in
                </Link>

                <Link to="/signup" className="nav-cta">
                  Get started <ArrowUpRight size={16} />
                </Link>
              </>
            )
          )}
        </div>
      </nav>

      <section className="hero-section">
        <div className="hero-content">
          <motion.div
            className="announcement"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <span className="announcement-dot" />
            A smarter way to deliver files
            <ChevronRight size={15} />
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            Your files.
            <br />
            Your rules.
            <br />
            <span>Delivered.</span>
          </motion.h1>

          <motion.p
            className="hero-description"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            Share files with confidence. Create secure delivery links,
            control who gets access, and know exactly when your files
            reach their destination.
          </motion.p>

          <motion.div
            className="hero-actions"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
          >
            {isAuthenticated ? (
              <Link to="/dashboard" className="primary-button">
                Go to Dashboard <ArrowRight size={17} />
              </Link>
            ) : (
              <Link to="/signup" className="primary-button">
                Start delivering <ArrowRight size={17} />
              </Link>
            )}

            <a href="#how-it-works" className="secondary-button">
              Explore how it works
            </a>
          </motion.div>

          <div className="hero-trust">
            <div className="trust-item">
              <ShieldCheck size={16} /> Secure by design
            </div>

            <span className="trust-divider" />

            <div className="trust-item">
              <Zap size={16} /> Simple to use
            </div>

            <span className="trust-divider" />

            <div className="trust-item">
              <LockKeyhole size={16} /> Your files, controlled
            </div>
          </div>
        </div>

        <motion.div
          className="product-visual"
          initial={{ opacity: 0, x: 35 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
        >
          <div className="visual-glow" />

          <div className="dashboard-window">
            <div className="window-topbar">
              <div className="window-dots">
                <i />
                <i />
                <i />
              </div>

              <span>app.droproute.com</span>
              <div className="window-menu">•••</div>
            </div>

            <div className="dashboard-content">
              <aside className="mock-sidebar">
                <div className="mock-brand">
                  <span className="brand-icon small">
                    <Link2 size={14} />
                  </span>
                  <strong>DropRoute</strong>
                </div>

                <div className="mock-nav active">
                  <FileText size={15} /> My files
                </div>

                <div className="mock-nav">
                  <Link2 size={15} /> Routes
                </div>

                <div className="mock-nav">
                  <Download size={15} /> Activity
                </div>

                <div className="mock-sidebar-bottom">
                  <div className="mock-avatar">JD</div>
                  <div>
                    <strong>John Doe</strong>
                    <small>Personal account</small>
                  </div>
                </div>
              </aside>

              <div className="mock-main">
                <div className="mock-heading">
                  <div>
                    <small>WORKSPACE / FILES</small>
                    <h3>My files</h3>
                  </div>

                  <span className="mock-upload">+ Upload file</span>
                </div>

                <div className="mock-stats">
                  <div className="mock-stat">
                    <small>Total files</small>
                    <strong>24</strong>
                  </div>

                  <div className="mock-stat">
                    <small>Active routes</small>
                    <strong>08</strong>
                  </div>
                </div>

                <div className="mock-table">
                  <div className="mock-table-heading">
                    <span>FILE NAME</span>
                    <span>STATUS</span>
                  </div>

                  <div className="mock-file-row">
                    <div className="mock-file-icon pdf">PDF</div>

                    <div className="mock-file-name">
                      <strong>Project Proposal.pdf</strong>
                      <small>2.4 MB</small>
                    </div>

                    <span className="status-pill">
                      <Check size={11} /> Active
                    </span>
                  </div>

                  <div className="mock-file-row">
                    <div className="mock-file-icon zip">ZIP</div>

                    <div className="mock-file-name">
                      <strong>Design Assets.zip</strong>
                      <small>18.6 MB</small>
                    </div>

                    <span className="status-pill">
                      <Check size={11} /> Active
                    </span>
                  </div>

                  <div className="mock-file-row">
                    <div className="mock-file-icon doc">DOC</div>

                    <div className="mock-file-name">
                      <strong>Contract Draft.docx</strong>
                      <small>840 KB</small>
                    </div>

                    <span className="expired-pill">Expired</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <motion.div
            className="floating-card delivery-card"
            animate={{ y: [0, -8, 0] }}
            transition={{
              duration: 4,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          >
            <div className="floating-icon">
              <ShieldCheck size={19} />
            </div>

            <div>
              <strong>Secure delivery</strong>
              <small>Access protected</small>
            </div>

            <Check size={18} className="floating-check" />
          </motion.div>

          <motion.div
            className="floating-card activity-card"
            animate={{ y: [0, 7, 0] }}
            transition={{
              duration: 4.5,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          >
            <div className="activity-icon">
              <Download size={18} />
            </div>

            <div>
              <strong>File downloaded</strong>
              <small>
                <Clock3 size={11} /> Just now
              </small>
            </div>
          </motion.div>
        </motion.div>
      </section>

      <section className="features-strip" id="features">
        <p>EVERYTHING YOU NEED TO DELIVER WITH CONFIDENCE</p>

        <div className="feature-highlights">
          <span>
            <LockKeyhole size={17} /> Access control
          </span>

          <span>
            <Clock3 size={17} /> Expiry settings
          </span>

          <span>
            <Download size={17} /> Download limits
          </span>

          <span>
            <ShieldCheck size={17} /> Delivery tracking
          </span>
        </div>
      </section>

      <section className="below-fold" id="how-it-works">
        <span>LESS SENDING. MORE CONTROL.</span>

        <h2>
          File sharing was never the hard part.
          <br />
          Controlling delivery was.
        </h2>

        <p>
          DropRoute gives you control over what happens after you share a file.
        </p>
      </section>

      <footer id="security">
        <Link to="/" className="brand">
          <span className="brand-icon">
            <Link2 size={19} />
          </span>
          <span>Drop<span>Route</span></span>
        </Link>

        <p>Deliver files. Keep control.</p>

        <span>© 2026 DropRoute. All rights reserved.</span>
      </footer>
    </main>
  )
}

export default LandingPage