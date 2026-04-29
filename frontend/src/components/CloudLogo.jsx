export default function CloudLogo({ dark = false, size = 36 }) {
  const stroke = dark ? '#0B1E3F' : '#00D4FF'
  const fill = dark ? '#0B1E3F' : '#00D4FF'

  return (
    <svg width={size} height={size * 0.72} viewBox="0 0 36 26" fill="none">
      <path
        d="M28 22H8C4.13 22 1 18.87 1 15C1 11.8 3.1 9.1 6.02 8.22C6.01 8.15 6 8.07 6 8C6 4.69 8.69 2 12 2C13.5 2 14.87 2.56 15.92 3.47C16.9 2.55 18.22 2 19.7 2C22.84 2 25.4 4.4 25.68 7.46C26.4 7.16 27.18 7 28 7C31.31 7 34 9.69 34 13C34 17.87 31.31 22 28 22Z"
        fill={fill}
        opacity="0.08"
      />
      <path
        d="M28 21H8C4.69 21 2 18.31 2 15C2 12.24 3.88 9.92 6.44 9.22C6.15 8.52 6 7.77 6 7C6 4.24 8.24 2 11 2C12.3 2 13.48 2.5 14.36 3.32C15.28 2.5 16.48 2 17.8 2C20.6 2 22.9 4.1 23.16 6.84C24.02 6.31 25.04 6 26.12 6C29.09 6 31.5 8.41 31.5 11.38C31.5 15.9 29.09 21 28 21Z"
        stroke={stroke}
        strokeWidth="1.2"
        fill="none"
        strokeLinejoin="round"
      />
    </svg>
  )
}