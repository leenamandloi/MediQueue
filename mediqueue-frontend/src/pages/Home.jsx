import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion } from "motion/react";
import {
  Activity,
  ArrowRight,
  CalendarDays,
  Clock3,
  ShieldCheck,
  Stethoscope,
  Users,
} from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

function Home() {
  const { hash } = useLocation();

  useEffect(() => {
    if (!hash) return;
    const targetId = hash.replace("#", "");
    const element = document.getElementById(targetId);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
  }, [hash]);

  return (
    <div className="app">
      <Navbar />

      <main>
        {/* Hero section */}
        <section className="hero" id="home">
          <motion.div
            className="hero-content"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          >
            <div className="eyebrow">
              <span className="status-dot"></span>
              SMARTER HEALTHCARE EXPERIENCE
            </div>

            <h1>
              Less waiting.
              <br />
              <span>More caring.</span>
            </h1>

            <p className="hero-description">
              Your health deserves your time, not a waiting room.
              Book appointments, get digital tokens, and track your
              hospital queue — all in one place.
            </p>

            <div className="hero-actions">
              <motion.div
                className="hero-btn-wrap"
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.97 }}
              >
                <Link to="/register" className="btn btn-primary">
                  Book an appointment <ArrowRight size={17} />
                </Link>
              </motion.div>
              <a href="#how-it-works" className="btn btn-secondary">
                Explore how it works
              </a>
            </div>

            <div className="hero-trust">
              <div className="trust-icon">
                <ShieldCheck size={19} />
              </div>
              <span>Simple, secure and patient-friendly healthcare</span>
            </div>
          </motion.div>

          {/* Queue preview card */}
          <div className="hero-visual">
            <div className="visual-circle circle-one"></div>
            <div className="visual-circle circle-two"></div>

            <motion.div
              className="queue-card"
              initial={{ opacity: 0, scale: 0.9, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.3 }}
              whileHover={{ scale: 1.02 }}
            >
              <div className="queue-card-header">
                <div>
                  <p className="card-label">YOUR QUEUE STATUS</p>
                  <h3>Good morning!</h3>
                </div>
                <span className="live-badge">
                  <span className="status-dot"></span>
                  Live preview
                </span>
              </div>

              <div className="token-box">
                <div>
                  <p className="card-label">YOUR TOKEN NUMBER</p>
                  <h2>A-024</h2>
                </div>
                <div className="token-icon">
                  <CalendarDays size={25} />
                </div>
              </div>

              <div className="queue-details">
                <div className="queue-detail">
                  <span className="detail-icon">
                    <Users size={19} />
                  </span>
                  <div>
                    <p className="card-label">People ahead</p>
                    <h3>
                      03 <small>patients</small>
                    </h3>
                  </div>
                </div>

                <div className="queue-detail">
                  <span className="detail-icon">
                    <Clock3 size={19} />
                  </span>
                  <div>
                    <p className="card-label">Estimated wait</p>
                    <h3>
                      25 <small>minutes</small>
                    </h3>
                  </div>
                </div>
              </div>

              <div className="queue-progress">
                <div className="progress-heading">
                  <span>Queue progress</span>
                  <strong>65%</strong>
                </div>
                <div className="progress-track">
                  <div className="progress-value"></div>
                </div>
                <p>Your turn is getting closer!</p>
              </div>
            </motion.div>

            <div className="floating-card">
              <span className="floating-icon">
                <Activity size={19} />
              </span>
              <div>
                <strong>Stay updated</strong>
                <p>Track your queue in real time</p>
              </div>
            </div>
          </div>
        </section>

        {/* Benefits */}
        <section className="benefits" id="services">
          <div className="section-heading">
            <span className="section-tag">WHY MEDIQUEUE?</span>
            <h2>Healthcare, made simpler.</h2>
            <p>Everything you need for a smoother hospital visit.</p>
          </div>

          <motion.div
            className="benefit-grid"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            variants={{
              hidden: {},
              visible: {
                transition: {
                  staggerChildren: 0.2,
                },
              },
            }}
          >
            <motion.article
              className="benefit-card"
              variants={{
                hidden: { opacity: 0, y: 35 },
                visible: {
                  opacity: 1,
                  y: 0,
                  transition: { duration: 0.6 },
                },
              }}
              whileHover={{ y: -7 }}
            >
              <div className="benefit-icon mint">
                <CalendarDays size={23} />
              </div>
              <h3>Easy appointments</h3>
              <p>Find doctors and schedule appointments without unnecessary hassle.</p>
            </motion.article>

            <motion.article
              className="benefit-card"
              variants={{
                hidden: { opacity: 0, y: 35 },
                visible: {
                  opacity: 1,
                  y: 0,
                  transition: { duration: 0.6 },
                },
              }}
              whileHover={{ y: -7 }}
            >
              <div className="benefit-icon blue">
                <Clock3 size={23} />
              </div>
              <h3>Live queue tracking</h3>
              <p>Know your token position and estimated waiting time.</p>
            </motion.article>

            <motion.article
              className="benefit-card"
              variants={{
                hidden: { opacity: 0, y: 35 },
                visible: {
                  opacity: 1,
                  y: 0,
                  transition: { duration: 0.6 },
                },
              }}
              whileHover={{ y: -7 }}
            >
              <div className="benefit-icon peach">
                <Stethoscope size={23} />
              </div>
              <h3>Better coordination</h3>
              <p>Help patients, doctors and receptionists stay connected.</p>
            </motion.article>
          </motion.div>
        </section>

        {/* How it works */}
        <section className="how-section" id="how-it-works">
          <div className="how-content">
            <span className="section-tag">A SIMPLE PROCESS</span>
            <h2>Your visit, in three easy steps.</h2>
            <p>
              Spend less time managing appointments and more time focusing on your
              health.
            </p>
          </div>

          <motion.div
            className="steps"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.3 }}
            variants={{
              hidden: {},
              visible: {
                transition: {
                  staggerChildren: 0.25,
                },
              },
            }}
          >
            <motion.div
              className="step"
              variants={{
                hidden: { opacity: 0, x: -30 },
                visible: {
                  opacity: 1,
                  x: 0,
                  transition: { duration: 0.6, ease: "easeOut" },
                },
              }}
              whileHover={{ x: 6 }}
            >
              <span>01</span>
              <h3>Choose your doctor</h3>
              <p>Browse departments and find the right specialist.</p>
            </motion.div>
            <motion.div
              className="step"
              variants={{
                hidden: { opacity: 0, x: -30 },
                visible: {
                  opacity: 1,
                  x: 0,
                  transition: { duration: 0.6, ease: "easeOut" },
                },
              }}
              whileHover={{ x: 6 }}
            >
              <span>02</span>
              <h3>Get your token</h3>
              <p>Book your appointment and receive a digital token.</p>
            </motion.div>
            <motion.div
              className="step"
              variants={{
                hidden: { opacity: 0, x: -30 },
                visible: {
                  opacity: 1,
                  x: 0,
                  transition: { duration: 0.6, ease: "easeOut" },
                },
              }}
              whileHover={{ x: 6 }}
            >
              <span>03</span>
              <h3>Track your turn</h3>
              <p>Follow your queue and estimated waiting time.</p>
            </motion.div>
          </motion.div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

export default Home;
