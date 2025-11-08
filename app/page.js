'use client';

import { useState, useEffect, useRef } from 'react';

const FIGHTERS = {
  naruto: {
    name: 'Naruto',
    color: '#FF8C00',
    secondaryColor: '#FFA500',
    hp: 100,
    techniques: [
      { name: 'Rasengan', damage: 25, cooldown: 2000, color: '#4169E1' },
      { name: 'Shadow Clone', damage: 15, cooldown: 1500, color: '#FFD700' },
      { name: 'Nine-Tails Chakra', damage: 35, cooldown: 3000, color: '#DC143C' }
    ]
  },
  sasuke: {
    name: 'Sasuke',
    color: '#1C1C4D',
    secondaryColor: '#4B0082',
    hp: 100,
    techniques: [
      { name: 'Chidori', damage: 30, cooldown: 2000, color: '#00BFFF' },
      { name: 'Fire Style', damage: 20, cooldown: 1500, color: '#FF4500' },
      { name: 'Sharingan', damage: 15, cooldown: 1000, color: '#DC143C' }
    ]
  },
  sakura: {
    name: 'Sakura',
    color: '#FF1493',
    secondaryColor: '#FFB6C1',
    hp: 100,
    techniques: [
      { name: 'Cherry Blossom Clash', damage: 28, cooldown: 2000, color: '#FF69B4' },
      { name: 'Medical Ninjutsu', damage: -20, cooldown: 3000, color: '#00FF00' },
      { name: 'Strength of 100', damage: 32, cooldown: 2500, color: '#FF1493' }
    ]
  }
};

export default function Game() {
  const [gameState, setGameState] = useState('select'); // select, fight, gameover
  const [player1Fighter, setPlayer1Fighter] = useState(null);
  const [player2Fighter, setPlayer2Fighter] = useState(null);
  const [player1, setPlayer1] = useState({ hp: 100, x: 150, y: 400, facing: 1, cooldowns: {} });
  const [player2, setPlayer2] = useState({ hp: 100, x: 650, y: 400, facing: -1, cooldowns: {} });
  const [projectiles, setProjectiles] = useState([]);
  const [particles, setParticles] = useState([]);
  const [keysPressed, setKeysPressed] = useState({});
  const animationFrame = useRef();
  const lastUpdate = useRef(Date.now());

  useEffect(() => {
    const handleKeyDown = (e) => {
      setKeysPressed(prev => ({ ...prev, [e.key.toLowerCase()]: true }));
    };

    const handleKeyUp = (e) => {
      setKeysPressed(prev => ({ ...prev, [e.key.toLowerCase()]: false }));
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  useEffect(() => {
    if (gameState !== 'fight') return;

    const gameLoop = () => {
      const now = Date.now();
      const delta = now - lastUpdate.current;
      lastUpdate.current = now;

      // Player 1 movement (WASD)
      setPlayer1(p1 => {
        let newX = p1.x;
        let newY = p1.y;

        if (keysPressed['a'] && p1.x > 50) newX -= 5;
        if (keysPressed['d'] && p1.x < 750) newX += 5;
        if (keysPressed['w'] && p1.y > 300) newY -= 5;
        if (keysPressed['s'] && p1.y < 500) newY += 5;

        const facing = newX > player2.x ? -1 : 1;

        // Update cooldowns
        const newCooldowns = { ...p1.cooldowns };
        Object.keys(newCooldowns).forEach(key => {
          newCooldowns[key] = Math.max(0, newCooldowns[key] - delta);
        });

        return { ...p1, x: newX, y: newY, facing, cooldowns: newCooldowns };
      });

      // Player 2 movement (Arrow keys)
      setPlayer2(p2 => {
        let newX = p2.x;
        let newY = p2.y;

        if (keysPressed['arrowleft'] && p2.x > 50) newX -= 5;
        if (keysPressed['arrowright'] && p2.x < 750) newX += 5;
        if (keysPressed['arrowup'] && p2.y > 300) newY -= 5;
        if (keysPressed['arrowdown'] && p2.y < 500) newY += 5;

        const facing = newX > player1.x ? -1 : 1;

        // Update cooldowns
        const newCooldowns = { ...p2.cooldowns };
        Object.keys(newCooldowns).forEach(key => {
          newCooldowns[key] = Math.max(0, newCooldowns[key] - delta);
        });

        return { ...p2, x: newX, y: newY, facing, cooldowns: newCooldowns };
      });

      // Player 1 attacks (Q, E, R)
      if (keysPressed['q'] && player1Fighter && (!player1.cooldowns[0] || player1.cooldowns[0] === 0)) {
        useTechnique(1, 0);
      }
      if (keysPressed['e'] && player1Fighter && (!player1.cooldowns[1] || player1.cooldowns[1] === 0)) {
        useTechnique(1, 1);
      }
      if (keysPressed['r'] && player1Fighter && (!player1.cooldowns[2] || player1.cooldowns[2] === 0)) {
        useTechnique(1, 2);
      }

      // Player 2 attacks (1, 2, 3 on numpad or regular)
      if (keysPressed['1'] && player2Fighter && (!player2.cooldowns[0] || player2.cooldowns[0] === 0)) {
        useTechnique(2, 0);
      }
      if (keysPressed['2'] && player2Fighter && (!player2.cooldowns[1] || player2.cooldowns[1] === 0)) {
        useTechnique(2, 1);
      }
      if (keysPressed['3'] && player2Fighter && (!player2.cooldowns[2] || player2.cooldowns[2] === 0)) {
        useTechnique(2, 2);
      }

      // Update projectiles
      setProjectiles(prev => {
        const updated = prev.map(proj => ({
          ...proj,
          x: proj.x + proj.vx,
          y: proj.y + proj.vy,
          life: proj.life - 1
        })).filter(proj => proj.life > 0 && proj.x > 0 && proj.x < 800);

        // Check collisions
        updated.forEach(proj => {
          if (proj.owner === 1) {
            const dist = Math.hypot(proj.x - player2.x, proj.y - player2.y);
            if (dist < 40 && !proj.hit) {
              proj.hit = true;
              setPlayer2(p => {
                const newHp = proj.damage < 0 ? Math.min(100, p.hp - proj.damage) : Math.max(0, p.hp - proj.damage);
                if (newHp <= 0) {
                  setTimeout(() => setGameState('gameover'), 100);
                }
                return { ...p, hp: newHp };
              });
              createParticles(proj.x, proj.y, proj.color);
            }
          } else {
            const dist = Math.hypot(proj.x - player1.x, proj.y - player1.y);
            if (dist < 40 && !proj.hit) {
              proj.hit = true;
              setPlayer1(p => {
                const newHp = proj.damage < 0 ? Math.min(100, p.hp - proj.damage) : Math.max(0, p.hp - proj.damage);
                if (newHp <= 0) {
                  setTimeout(() => setGameState('gameover'), 100);
                }
                return { ...p, hp: newHp };
              });
              createParticles(proj.x, proj.y, proj.color);
            }
          }
        });

        return updated.filter(proj => !proj.hit);
      });

      // Update particles
      setParticles(prev => prev.map(p => ({
        ...p,
        x: p.x + p.vx,
        y: p.y + p.vy,
        life: p.life - 1
      })).filter(p => p.life > 0));

      animationFrame.current = requestAnimationFrame(gameLoop);
    };

    animationFrame.current = requestAnimationFrame(gameLoop);

    return () => {
      if (animationFrame.current) {
        cancelAnimationFrame(animationFrame.current);
      }
    };
  }, [gameState, keysPressed, player1, player2, player1Fighter, player2Fighter]);

  const createParticles = (x, y, color) => {
    const newParticles = [];
    for (let i = 0; i < 15; i++) {
      newParticles.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 8,
        vy: (Math.random() - 0.5) * 8,
        color,
        life: 30,
        size: Math.random() * 6 + 3
      });
    }
    setParticles(prev => [...prev, ...newParticles]);
  };

  const useTechnique = (playerNum, techIndex) => {
    const fighter = playerNum === 1 ? player1Fighter : player2Fighter;
    const player = playerNum === 1 ? player1 : player2;
    const tech = FIGHTERS[fighter].techniques[techIndex];

    if (playerNum === 1) {
      setPlayer1(p => ({
        ...p,
        cooldowns: { ...p.cooldowns, [techIndex]: tech.cooldown }
      }));
    } else {
      setPlayer2(p => ({
        ...p,
        cooldowns: { ...p.cooldowns, [techIndex]: tech.cooldown }
      }));
    }

    const speedMultiplier = player.facing;

    setProjectiles(prev => [...prev, {
      x: player.x,
      y: player.y,
      vx: 8 * speedMultiplier,
      vy: 0,
      color: tech.color,
      damage: tech.damage,
      owner: playerNum,
      life: 100,
      hit: false,
      size: 20
    }]);

    createParticles(player.x, player.y, tech.color);
  };

  const selectFighter = (playerNum, fighter) => {
    if (playerNum === 1) {
      setPlayer1Fighter(fighter);
      setPlayer1(p => ({ ...p, hp: FIGHTERS[fighter].hp }));
    } else {
      setPlayer2Fighter(fighter);
      setPlayer2(p => ({ ...p, hp: FIGHTERS[fighter].hp }));
    }

    if (playerNum === 1 && player2Fighter) {
      setGameState('fight');
    } else if (playerNum === 2 && player1Fighter) {
      setGameState('fight');
    }
  };

  const resetGame = () => {
    setGameState('select');
    setPlayer1Fighter(null);
    setPlayer2Fighter(null);
    setPlayer1({ hp: 100, x: 150, y: 400, facing: 1, cooldowns: {} });
    setPlayer2({ hp: 100, x: 650, y: 400, facing: -1, cooldowns: {} });
    setProjectiles([]);
    setParticles([]);
    setKeysPressed({});
  };

  if (gameState === 'select') {
    return (
      <div style={styles.container}>
        <h1 style={styles.title}>NARUTO FIGHTER</h1>
        <div style={styles.selectionContainer}>
          <div style={styles.playerSelection}>
            <h2 style={styles.playerTitle}>Player 1</h2>
            {player1Fighter ? (
              <div style={{ ...styles.selectedFighter, backgroundColor: FIGHTERS[player1Fighter].color }}>
                {FIGHTERS[player1Fighter].name}
              </div>
            ) : (
              <div style={styles.fighterGrid}>
                {Object.keys(FIGHTERS).map(key => (
                  <button
                    key={key}
                    onClick={() => selectFighter(1, key)}
                    style={{ ...styles.fighterButton, backgroundColor: FIGHTERS[key].color }}
                  >
                    {FIGHTERS[key].name}
                  </button>
                ))}
              </div>
            )}
            {player1Fighter && (
              <div style={styles.controls}>
                <p>Move: WASD</p>
                <p>Attacks: Q, E, R</p>
              </div>
            )}
          </div>
          <div style={styles.playerSelection}>
            <h2 style={styles.playerTitle}>Player 2</h2>
            {player2Fighter ? (
              <div style={{ ...styles.selectedFighter, backgroundColor: FIGHTERS[player2Fighter].color }}>
                {FIGHTERS[player2Fighter].name}
              </div>
            ) : (
              <div style={styles.fighterGrid}>
                {Object.keys(FIGHTERS).map(key => (
                  <button
                    key={key}
                    onClick={() => selectFighter(2, key)}
                    style={{ ...styles.fighterButton, backgroundColor: FIGHTERS[key].color }}
                  >
                    {FIGHTERS[key].name}
                  </button>
                ))}
              </div>
            )}
            {player2Fighter && (
              <div style={styles.controls}>
                <p>Move: Arrow Keys</p>
                <p>Attacks: 1, 2, 3</p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (gameState === 'gameover') {
    const winner = player1.hp > 0 ? FIGHTERS[player1Fighter].name : FIGHTERS[player2Fighter].name;
    return (
      <div style={styles.container}>
        <h1 style={styles.title}>GAME OVER</h1>
        <h2 style={styles.winnerText}>{winner} WINS!</h2>
        <button onClick={resetGame} style={styles.restartButton}>
          Play Again
        </button>
      </div>
    );
  }

  return (
    <div style={styles.gameContainer}>
      <div style={styles.hud}>
        <div style={styles.playerHud}>
          <div style={styles.playerInfo}>
            <span style={{ color: FIGHTERS[player1Fighter].color, fontSize: '24px', fontWeight: 'bold' }}>
              {FIGHTERS[player1Fighter].name}
            </span>
            <div style={styles.healthBar}>
              <div style={{ ...styles.healthFill, width: `${player1.hp}%`, backgroundColor: FIGHTERS[player1Fighter].color }} />
            </div>
          </div>
          <div style={styles.techniques}>
            {FIGHTERS[player1Fighter].techniques.map((tech, i) => (
              <div key={i} style={styles.technique}>
                <div style={{ ...styles.techniqueButton, opacity: player1.cooldowns[i] > 0 ? 0.5 : 1, backgroundColor: tech.color }}>
                  {tech.name} ({['Q', 'E', 'R'][i]})
                </div>
              </div>
            ))}
          </div>
        </div>
        <div style={styles.playerHud}>
          <div style={styles.playerInfo}>
            <span style={{ color: FIGHTERS[player2Fighter].color, fontSize: '24px', fontWeight: 'bold' }}>
              {FIGHTERS[player2Fighter].name}
            </span>
            <div style={styles.healthBar}>
              <div style={{ ...styles.healthFill, width: `${player2.hp}%`, backgroundColor: FIGHTERS[player2Fighter].color }} />
            </div>
          </div>
          <div style={styles.techniques}>
            {FIGHTERS[player2Fighter].techniques.map((tech, i) => (
              <div key={i} style={styles.technique}>
                <div style={{ ...styles.techniqueButton, opacity: player2.cooldowns[i] > 0 ? 0.5 : 1, backgroundColor: tech.color }}>
                  {tech.name} ({i + 1})
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <svg width="800" height="600" style={styles.arena}>
        <defs>
          <linearGradient id="ground" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" style={{ stopColor: '#8B4513', stopOpacity: 1 }} />
            <stop offset="100%" style={{ stopColor: '#654321', stopOpacity: 1 }} />
          </linearGradient>
        </defs>
        <rect width="800" height="600" fill="#87CEEB" />
        <rect y="520" width="800" height="80" fill="url(#ground)" />

        {/* Player 1 */}
        <g transform={`translate(${player1.x}, ${player1.y})`}>
          <circle r="30" fill={FIGHTERS[player1Fighter].color} />
          <circle cx={player1.facing * 10} cy="-10" r="8" fill={FIGHTERS[player1Fighter].secondaryColor} />
          <circle cx={player1.facing * -10} cy="-10" r="8" fill={FIGHTERS[player1Fighter].secondaryColor} />
          <ellipse cx="0" cy="15" rx="12" ry="8" fill="#FFE4C4" />
          <rect x="-5" y="30" width="10" height="25" fill={FIGHTERS[player1Fighter].color} />
          <rect x="-20" y="35" width="10" height="20" fill={FIGHTERS[player1Fighter].secondaryColor} />
          <rect x="10" y="35" width="10" height="20" fill={FIGHTERS[player1Fighter].secondaryColor} />
        </g>

        {/* Player 2 */}
        <g transform={`translate(${player2.x}, ${player2.y})`}>
          <circle r="30" fill={FIGHTERS[player2Fighter].color} />
          <circle cx={player2.facing * 10} cy="-10" r="8" fill={FIGHTERS[player2Fighter].secondaryColor} />
          <circle cx={player2.facing * -10} cy="-10" r="8" fill={FIGHTERS[player2Fighter].secondaryColor} />
          <ellipse cx="0" cy="15" rx="12" ry="8" fill="#FFE4C4" />
          <rect x="-5" y="30" width="10" height="25" fill={FIGHTERS[player2Fighter].color} />
          <rect x="-20" y="35" width="10" height="20" fill={FIGHTERS[player2Fighter].secondaryColor} />
          <rect x="10" y="35" width="10" height="20" fill={FIGHTERS[player2Fighter].secondaryColor} />
        </g>

        {/* Projectiles */}
        {projectiles.map((proj, i) => (
          <circle
            key={i}
            cx={proj.x}
            cy={proj.y}
            r={proj.size}
            fill={proj.color}
            opacity={0.8}
          />
        ))}

        {/* Particles */}
        {particles.map((particle, i) => (
          <circle
            key={i}
            cx={particle.x}
            cy={particle.y}
            r={particle.size}
            fill={particle.color}
            opacity={particle.life / 30}
          />
        ))}
      </svg>
    </div>
  );
}

const styles = {
  container: {
    width: '100vw',
    height: '100vh',
    backgroundColor: '#1a1a2e',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#fff',
    fontFamily: 'Arial, sans-serif'
  },
  title: {
    fontSize: '64px',
    marginBottom: '50px',
    textShadow: '4px 4px 8px rgba(0,0,0,0.5)',
    color: '#FFD700'
  },
  selectionContainer: {
    display: 'flex',
    gap: '100px'
  },
  playerSelection: {
    textAlign: 'center'
  },
  playerTitle: {
    fontSize: '32px',
    marginBottom: '30px'
  },
  fighterGrid: {
    display: 'flex',
    flexDirection: 'column',
    gap: '15px'
  },
  fighterButton: {
    padding: '20px 40px',
    fontSize: '24px',
    border: 'none',
    borderRadius: '10px',
    cursor: 'pointer',
    color: '#fff',
    fontWeight: 'bold',
    transition: 'transform 0.2s',
    textShadow: '2px 2px 4px rgba(0,0,0,0.5)'
  },
  selectedFighter: {
    padding: '30px 50px',
    fontSize: '32px',
    borderRadius: '15px',
    fontWeight: 'bold',
    color: '#fff',
    textShadow: '2px 2px 4px rgba(0,0,0,0.5)'
  },
  controls: {
    marginTop: '30px',
    fontSize: '18px',
    lineHeight: '1.8'
  },
  gameContainer: {
    width: '100vw',
    height: '100vh',
    backgroundColor: '#1a1a2e',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center'
  },
  hud: {
    width: '800px',
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: '20px'
  },
  playerHud: {
    width: '380px'
  },
  playerInfo: {
    marginBottom: '10px'
  },
  healthBar: {
    width: '100%',
    height: '30px',
    backgroundColor: '#333',
    borderRadius: '15px',
    overflow: 'hidden',
    marginTop: '10px',
    border: '2px solid #fff'
  },
  healthFill: {
    height: '100%',
    transition: 'width 0.3s'
  },
  techniques: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    marginTop: '15px'
  },
  technique: {
    display: 'flex',
    alignItems: 'center'
  },
  techniqueButton: {
    padding: '8px 12px',
    borderRadius: '8px',
    fontSize: '14px',
    fontWeight: 'bold',
    color: '#fff',
    width: '100%',
    textAlign: 'center',
    textShadow: '1px 1px 2px rgba(0,0,0,0.5)'
  },
  arena: {
    border: '4px solid #FFD700',
    borderRadius: '10px',
    boxShadow: '0 0 20px rgba(0,0,0,0.5)'
  },
  winnerText: {
    fontSize: '48px',
    marginBottom: '40px',
    color: '#FFD700'
  },
  restartButton: {
    padding: '20px 60px',
    fontSize: '28px',
    backgroundColor: '#4CAF50',
    border: 'none',
    borderRadius: '10px',
    color: '#fff',
    cursor: 'pointer',
    fontWeight: 'bold',
    boxShadow: '0 4px 8px rgba(0,0,0,0.3)'
  }
};
