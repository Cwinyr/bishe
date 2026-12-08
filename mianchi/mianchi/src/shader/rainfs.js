const rainFs = /*glsl*/ `

uniform sampler2D colorTexture;
varying vec2 v_textureCoordinates;

// ========== 雨水强度控制参数（由JS传入） ==========
uniform float u_rainIntensity; // 0.0-1.0，控制整体雨势
uniform float u_rainSpeed;     // 1.0-3.0，控制下落速度
uniform float u_rainDensity;   // 0.5-2.0，控制雨滴密度

// 噪声函数
float hash(float n) {
    return fract(sin(n) * 43758.5453123);
}

// 2D噪声
float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

// 距离函数 - 用于画椭圆雨滴
float sdEllipse(vec2 p, vec2 r) {
    vec2 k = abs(p) / r;
    return (length(k) - 1.0) * min(r.x, r.y);
}

void main() {
    // 获取时间和分辨率
    float time = czm_frameNumber / (50.0 / u_rainSpeed);
    vec2 resolution = czm_viewport.zw;
    vec2 uv = (gl_FragCoord.xy * 2.0 - resolution.xy) / min(resolution.x, resolution.y);

    // 基础颜色
    vec4 baseColor = texture2D(colorTexture, v_textureCoordinates);

    // 根据强度动态调整密度系数
    float densityMultiplier = 0.5 + u_rainDensity * 0.6;

    // 风向偏移（微微倾斜，模拟风）
    float windOffset = 0.35;

    // ========== 第一层：细雨（小雨效果） ==========
    vec2 uv1 = uv * 90.0 * densityMultiplier;
    uv1.x += uv1.y * windOffset;
    uv1.y += time * 3.5;
    vec2 grid1 = fract(uv1);
    vec2 idx1 = floor(uv1);

    float rain1 = 0.0;
    float r1 = hash(idx1);
    if (r1 > 0.82 - u_rainIntensity * 0.12) {
        // 细雨滴位置
        float ypos = fract(grid1.y + hash(idx1.x) * 2.0);
        float xpos = grid1.x - 0.5;

        // 细长雨滴形状
        float dropWidth = smoothstep(0.04, 0.0, abs(xpos));
        float dropLength = smoothstep(1.0, 0.85, ypos) * smoothstep(0.0, 0.15, ypos);

        // 雨滴头部高光
        float highlight = smoothstep(0.025, 0.0, abs(xpos)) * smoothstep(0.85, 0.75, ypos);

        rain1 = dropWidth * dropLength * 0.25 * u_rainIntensity + highlight * 0.15;
    }

    // ========== 第二层：中等雨滴 ==========
    vec2 uv2 = uv * 50.0 * densityMultiplier;
    uv2.x += uv2.y * windOffset;
    uv2.y += time * 2.5;
    vec2 grid2 = fract(uv2);
    vec2 idx2 = floor(uv2);

    float rain2 = 0.0;
    float r2 = hash(idx2 * 1.73);
    if (r2 > 0.86 - u_rainIntensity * 0.08) {
        float ypos = fract(grid2.y + hash(idx2.x * 3.11) * 1.6);
        float xpos = grid2.x - 0.5;

        // 中等雨滴，稍宽
        float dropWidth = smoothstep(0.06, 0.0, abs(xpos));
        float dropLength = smoothstep(1.0, 0.72, ypos) * smoothstep(0.0, 0.18, ypos);

        // 头部高光更明显
        float highlight = smoothstep(0.035, 0.0, abs(xpos)) * smoothstep(0.72, 0.55, ypos);

        rain2 = dropWidth * dropLength * 0.5 * u_rainIntensity + highlight * 0.35;
    }

    // ========== 第三层：大雨滴（主雨层） ==========
    vec2 uv3 = uv * 32.0 * densityMultiplier;
    uv3.x += uv3.y * windOffset;
    uv3.y += time * 1.6;
    vec2 grid3 = fract(uv3);
    vec2 idx3 = floor(uv3);

    float rain3 = 0.0;
    float r3 = hash(idx3 * 2.39);
    if (r3 > 0.88 - u_rainIntensity * 0.06) {
        float ypos = fract(grid3.y + hash(idx3.x * 5.23) * 1.3);
        float xpos = grid3.x - 0.5;

        // 大雨滴，宽而短
        float dropWidth = smoothstep(0.1, 0.0, abs(xpos));
        float dropLength = smoothstep(1.0, 0.6, ypos) * smoothstep(0.0, 0.22, ypos);

        // 头部高光 - 明亮的水珠效果
        float highlight = smoothstep(0.045, 0.0, abs(xpos)) * smoothstep(0.6, 0.35, ypos);

        rain3 = dropWidth * dropLength * 0.7 * u_rainIntensity + highlight * 0.55;
    }

    // ========== 第四层：暴雨大滴（极端雨势） ==========
    vec2 uv4 = uv * 20.0 * densityMultiplier;
    uv4.x += uv4.y * windOffset;
    uv4.y += time * 1.0;
    vec2 grid4 = fract(uv4);
    vec2 idx4 = floor(uv4);

    float rain4 = 0.0;
    float r4 = hash(idx4 * 3.17);
    if (r4 > 0.92 - u_rainIntensity * 0.04) {
        float ypos = fract(grid4.y + hash(idx4.x * 7.31) * 1.1);
        float xpos = grid4.x - 0.5;

        // 暴雨大滴
        float dropWidth = smoothstep(0.14, 0.0, abs(xpos));
        float dropLength = smoothstep(1.0, 0.5, ypos) * smoothstep(0.0, 0.28, ypos);

        // 头部高光 - 很大的水珠
        float highlight = smoothstep(0.06, 0.0, abs(xpos)) * smoothstep(0.5, 0.25, ypos);

        rain4 = dropWidth * dropLength * 0.6 * u_rainIntensity + highlight * 0.6;
    }

    // ========== 混合所有雨滴层 ==========
    float totalRain = rain1 + rain2 + rain3 + rain4;

    // 雨滴颜色 - 更自然的蓝灰色调
    vec3 rainColor = mix(
        vec3(0.4, 0.5, 0.6),  // 雨滴基底色
        vec3(0.9, 0.95, 1.0),  // 头部高光（接近白色）
        smoothstep(0.0, 1.0, totalRain * 0.6)
    );

    // 应用雨滴效果
    vec3 finalColor = baseColor.rgb + rainColor * totalRain * 0.65;

    // 雨雾效果 - 根据雨势增强
    float fogBase = 0.02 + u_rainIntensity * 0.08;
    float fogPulse = sin(time * 0.3) * 0.015 + 0.015;
    float fogAmount = fogBase + fogPulse;
    finalColor = mix(finalColor, vec3(0.7, 0.75, 0.82), fogAmount * smoothstep(0.0, 0.5, totalRain));

    // 轻微的亮度降低（雨天光线暗）
    finalColor *= (1.0 - u_rainIntensity * 0.08);

    gl_FragColor = vec4(clamp(finalColor, 0.0, 1.0), baseColor.a);
}
`;

export default rainFs;
