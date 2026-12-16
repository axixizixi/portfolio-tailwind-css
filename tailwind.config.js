/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['index.html'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Host Grotesk"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'Consolas', 'monospace'],
      },
      colors: {
        ink: '#1c1616',    // teks utama dan section gelap
        soft: '#6b6160',   // teks pendukung
        faint: '#948a88',  // bagian kedua judul besar
        line: '#e8e3e1',   // garis tipis
        brand: '#7b1e34',  // maroon almamater
      },
    },
  },
  plugins: [],
}
