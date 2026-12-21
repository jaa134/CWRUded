<script setup lang="ts">
  const id = useId();
  const dark = useState<boolean>("dark");
</script>

<template>
  <svg
    class="campus-art"
    viewBox="0 0 480 190"
    aria-hidden="true"
  >
    <defs>
      <linearGradient
        :id="id + 'sky'"
        x1="0"
        x2="0"
        y1="0"
        y2="1"
      >
        <stop :stop-color="dark ? '#213766' : '#daeaff'" />
        <stop
          offset="1"
          :stop-color="dark ? '#574973' : '#f6f4ff'"
        />
      </linearGradient>

      <g :id="id + 'tree'">
        <path
          d="M-17 -17C-28 -31 -17 -52 -9 -66Q1 -85 12 -59C32 -17 15 -10 0 -10Z"
          fill="var(--leaf)"
        />

        <path
          d="M1 -72Q12 -49 -4 -30Q-9 -21 -12 -14Q16 -4 20 -26Q24 -41 6 -69Z"
          fill="var(--pine)"
        />

        <path
          d="M0 0V-47m0 24-11-10M0-30l9-9"
          fill="none"
          stroke="var(--bark)"
          stroke-width="3"
          stroke-linecap="round"
        />
      </g>

      <g :id="id + 'windows'">
        <rect
          v-for="i in 4"
          :key="i"
          :x="(i - 1) * 14"
          width="7"
          height="14"
          rx="1"
          fill="var(--glass)"
          stroke="var(--stone)"
          stroke-width="2"
        />
      </g>
    </defs>

    <path
      d="M36 163Q38 79 111 77Q148 12 226 17Q308 -7 361 63Q438 56 445 164Z"
      :fill="'url(#' + id + 'sky)'"
    />

    <g v-if="dark">
      <path
        d="M323 36a16 16 0 1 0 14 20q-20 0-14-20"
        fill="#fff1bc"
      />

      <g fill="#ffeac3">
        <circle
          v-for="n in 17"
          :key="n"
          :cx="141 + ((n * 83) % 190)"
          :cy="34 + ((n * 43) % 42)"
          :r="0.7 + (n % 2) * 0.7"
        />
        <path d="m114 80 2-6 2 6 6 2-6 2-2 6-2-6-6-2zm170-47 1-5 2 5 5 2-5 1-2 5-1-5-5-1z" />
      </g>
    </g>

    <g v-else>
      <circle
        cx="321"
        cy="50"
        r="18"
        fill="#ffcd66"
      />

      <path
        d="M92 82q8-10 15-7q14-22 30-6q8-4 18 7q9-1 14 6ZM302 69q6-10 16-9q10-14 23-6q15-3 23 15Z"
        fill="#fff"
        opacity=".89"
      />

      <path
        d="M146 46q6-3 11 4q4-7 11-5M180 34q5-1 8 4q4-6 9-4"
        stroke="#6584b7"
        stroke-width="2.5"
        fill="none"
        stroke-linecap="round"
      />
    </g>

    <path
      d="M69 158v-47h28V97h38v17h26V81h47v77m84 0V95h18V75h27v21h44v11h30v51"
      fill="var(--horizon)"
    />

    <path
      d="M56 160Q126 134 158 144L317 137Q402 137 433 162Z"
      fill="var(--pine)"
    />

    <path
      d="M82 157V103l76-22v76"
      fill="var(--glass)"
    />

    <path
      d="M82 105l76-22M82 127l76-13M82 143l76-5M98 157v-55m20 55V94m20 63V89"
      stroke="var(--stone)"
      stroke-width="4"
      fill="none"
    />

    <path
      d="M165 154V88H318V154"
      fill="var(--brick)"
    />

    <path
      d="M153 94l14-24H315l17 24Z"
      fill="var(--slate)"
    />

    <path
      d="M159 94h167"
      stroke="var(--stone)"
      stroke-width="6"
    />

    <g
      v-for="x in [171, 264]"
      :key="x"
    >
      <use
        :href="'#' + id + 'windows'"
        :x="x"
        y="103"
      />

      <use
        :href="'#' + id + 'windows'"
        :x="x"
        y="126"
      />
    </g>

    <path
      d="M215 155V66h52v89"
      fill="var(--tower)"
    />

    <path
      d="M222 70V52h38v18Z"
      fill="var(--stone)"
    />

    <path
      d="M219 52q4-18 22-23q18 5 22 23Z"
      fill="var(--slate)"
    />

    <path
      d="M241 33V16"
      stroke="var(--slate)"
      stroke-width="3"
    />

    <path
      d="M242 16l20 5-20 6Z"
      fill="#416cf8"
    />

    <path
      d="M230 56v10m11-10v10m11-10v10"
      stroke="var(--glass)"
      stroke-width="5"
    />

    <path
      d="M209 73h64m-60 38h56"
      stroke="var(--stone)"
      stroke-width="6"
    />

    <circle
      cx="241"
      cy="92"
      r="12"
      fill="#fff4d0"
    />

    <path
      d="M241 83v9l6 3"
      fill="none"
      stroke="#323f6a"
      stroke-linecap="round"
      stroke-width="2.5"
    />

    <path
      d="M230 157v-23a11 11 0 1 1 22 0v23"
      fill="var(--glass)"
      stroke="var(--stone)"
      stroke-width="5"
    />

    <path
      d="M324 157V91l64 21v45Z"
      fill="var(--tower)"
    />

    <path
      d="M321 91l71 23m-71 10 71 14"
      stroke="var(--stone)"
      stroke-width="6"
    />

    <path
      d="M331 105l50 16v8l-50-12Zm0 29 50 10v7l-50-5Z"
      fill="var(--glass)"
    />

    <ellipse
      cx="240"
      cy="162"
      rx="208"
      ry="10"
      fill="var(--grass)"
    />

    <path
      d="M221 152h42l27 20h-99Z"
      fill="var(--stone)"
    />

    <use
      v-for="[x, y, k] in [
        [49, 163, 0.74],
        [83, 158, 1.12],
        [155, 162, 0.82],
        [324, 159, 1.1],
        [389, 158, 0.8],
        [421, 163, 1.07],
      ]"
      :key="x"
      :href="'#' + id + 'tree'"
      :transform="'translate(' + x + ' ' + y + ') scale(' + k + ')'"
    />

    <path
      d="M27 166q2-13 18-7q9-24 31-11q23-7 33 15m236 0q14-27 31-10q25-19 35 5q21-12 40 8Z"
      fill="var(--pine)"
    />

    <path
      d="M185 161v-33m112 33v-33"
      stroke="var(--bark)"
      stroke-width="3"
    />

    <circle
      v-for="x in [185, 297]"
      :key="x"
      :cx="x"
      cy="127"
      r="5.5"
      fill="#ffe4a0"
      stroke="var(--bark)"
      stroke-width="2"
    />

    <path
      d="M16 166h147m154 0h146M151 179h27m109 1h49"
      fill="none"
      stroke="var(--bark)"
      stroke-width="3"
      stroke-linecap="round"
      opacity=".5"
    />
  </svg>
</template>

<style>
  .campus-art {
    width: min(340px, 95%);
    height: auto;
    margin-bottom: 4px;

    --leaf: #81c5a4;
    --pine: #499882;
    --grass: #94cc9f;
    --bark: #325373;
    --stone: #fff1d7;
    --slate: #3f5986;
    --glass: #496e97;
    --brick: #dd8666;
    --tower: #bc6653;
    --horizon: #b7cfee;
  }

  :root[data-theme="dark"] .campus-art {
    --leaf: #326964;
    --pine: #244f54;
    --grass: #41756e;
    --bark: #6a88a7;
    --stone: #7793bb;
    --slate: #2c4067;
    --glass: #ffd78a;
    --brick: #835264;
    --tower: #985f66;
    --horizon: #41547d;
  }
</style>
