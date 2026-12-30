import { createElement } from 'react'
import { useEffect, useState } from 'react'
import {
  Cloud,
  CloudSun,
  CloudRain,
  Sun,
  Moon,
  Wind,
  Droplets,
  MapPin,
  ChevronDown,
  Snowflake,
  CloudLightning,
} from 'lucide-react'
import { useApp } from './context'
import { regions, towns } from './data'
import { Select } from './ui'
import { forecast } from './forecast'

const highTemp = (value) => Number(value.toFixed(1)) + '°C'

const symbol = (code, day = true) =>
  code < 2
    ? day
      ? Sun
      : Moon
    : code === 2
      ? CloudSun
      : code < 50
        ? Cloud
        : code >= 95
          ? CloudLightning
          : code >= 71 && code <= 77
            ? Snowflake
            : CloudRain
export function Weather({ large = false }) {
  const { city, setCity, modal } = useApp()
  const [result, set] = useState(null),
    [retry, reload] = useState(0)
  useEffect(() => {
    let active = true
    forecast(city)
      .then((w) => {
        if (active) set({ city, value: w })
      })
      .catch(() => {
        if (active) set({ city, value: false })
      })
    return () => {
      active = false
    }
  }, [city, retry])
  const weather = result?.city === city ? result.value : null
  const c = weather?.current,
    I = c ? symbol(c.weather_code, c.is_day) : CloudSun
  const temp = c
    ? Math.round(c.temperature_2m) + '°C'
    : weather === false
      ? 'ამინდი'
      : '…'
  if (!large)
    return (
      <button
        className="weather"
        aria-haspopup="dialog"
        aria-label={`${weather?.stale ? '≈ ' : ''}${temp} ${towns[city]} · ამინდის პროგნოზი`}
        onClick={() => modal({ type: 'weather' })}
      >
        {createElement(I, { color: '#ffcf71', size: 30 })}
        <b>
          {weather?.stale ? '≈ ' : ''}
          {temp}
        </b>
        <span aria-hidden="true"> </span>
        <MapPin size={17} />
        {towns[city]}
        <ChevronDown size={16} />
      </button>
    )
  return (
    <div className="stack">
      <Select
        label="რეგიონი"
        options={regions}
        value={regions[city]}
        change={(r) => {
          set(null)
          setCity(regions.indexOf(r))
        }}
      />
      {c ? (
        <>
          {weather.stale && (
            <small role="status">
              განახლება ვერ მოხერხდა. ნაჩვენებია{' '}
              {new Date(weather.fetchedAt).toLocaleTimeString('ka-GE', {
                timeZone: 'Asia/Tbilisi',
                hour: '2-digit',
                minute: '2-digit',
              })}{' '}
              საათზე მიღებული პროგნოზი.
            </small>
          )}
          <div className="weatherBig">
            <div className="row">
              {createElement(I)}
              <strong>{temp}</strong>
              {towns[city]}
            </div>
            <div className="row conditions">
              <span><Droplets size={18} /> ტენიანობა {c.relative_humidity_2m}%</span>
              <span><Wind size={18} /> ქარი {c.wind_speed_10m} კმ/სთ</span>
            </div>
          </div>
          <div
            className="forecast"
            role="group"
            aria-label="ხუთი დღის მაქსიმუმები"
          >
            {weather.daily.time.map((date, i) => {
              const D = symbol(weather.daily.weather_code[i])
              return (
                <div key={date}>
                  <small>
                    <time dateTime={date}>
                      {i === 0
                        ? 'დღეს'
                        : date.slice(5).split('-').reverse().join('/')}
                    </time>
                  </small>
                  {createElement(D)}
                  <b>{highTemp(weather.daily.temperature_2m_max[i])}</b>
                </div>
              )
            })}
          </div>
          <small className="forecastNote">
            დღის მაქსიმუმი{' '}
            <strong>{highTemp(weather.daily.temperature_2m_max[0])}</strong> ·{' '}
            {weather.source === 'met.no' ? (
              <>
                საათობრივი პროგნოზის შეჯამება ·{' '}
                <a href="https://www.met.no/" target="_blank" rel="noreferrer">
                  MET Norway
                </a>{' '}
                ·{' '}
                <a
                  href="https://creativecommons.org/licenses/by/4.0/"
                  target="_blank"
                  rel="noreferrer"
                >
                  CC BY 4.0
                </a>
              </>
            ) : (
              <a
                href="https://open-meteo.com/"
                target="_blank"
                rel="noreferrer"
              >
                Open-Meteo
              </a>
            )}
          </small>
        </>
      ) : weather === false ? (
        <button
          className="btn"
          onClick={() => {
            set(null)
            reload(retry + 1)
          }}
        >
          პროგნოზი ვერ ჩაიტვირთა · სცადე ხელახლა
        </button>
      ) : (
        <span role="status">პროგნოზი იტვირთება…</span>
      )}
    </div>
  )
}
