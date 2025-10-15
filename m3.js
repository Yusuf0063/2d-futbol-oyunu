// m3.js: Minimal 2D Matrix Helper for WebGL (Projection & Orthographic)
export const m3 = {
  /**
   * Orthographic projection matrix oluşturur (2D canvas için).
   * @param {number} left - Sol kenar
   * @param {number} right - Sağ kenar
   * @param {number} bottom - Alt kenar
   * @param {number} top - Üst kenar
   * @param {number} near - Yakın düzlem
   * @param {number} far - Uzak düzlem
   * @returns {Float32Array} 3x3 matrix array
   */
  orthographic: (left, right, bottom, top, near, far) => {
    const width = right - left;
    const height = top - bottom;
    const p = new Float32Array(9);
    p[0] = 2 / width;
    p[1] = 0;
    p[2] = 0;
    p[3] = 0;
    p[4] = -2 / height;
    p[5] = 0;
    p[6] = -(left + right) / width;
    p[7] = (top + bottom) / height;
    p[8] = 1; // Homogeneous coordinate
    return p;
  },

  /**
   * Canvas boyutlarına göre projection matrix (kısayol).
   * @param {number} width - Canvas genişliği
   * @param {number} height - Canvas yüksekliği
   * @returns {Float32Array} Projection matrix
   */
  projection: (width, height) => {
    return m3.orthographic(0, width, height, 0, -1, 1);
  },
};
