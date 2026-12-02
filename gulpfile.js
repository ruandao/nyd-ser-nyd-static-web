"use strict";

// Load plugins
const autoprefixer = require("gulp-autoprefixer");
const browsersync = require("browser-sync").create();
const cleanCSS = require("gulp-clean-css");
const del = require("del");
const fs = require("node:fs/promises");
const gulp = require("gulp");
const header = require("gulp-header");
const path = require("node:path");
const plumber = require("gulp-plumber");
const rename = require("gulp-rename");
const sass = require("gulp-sass")(require("sass"));
const uglify = require("gulp-uglify");

// Load package.json for banner
const pkg = require('./package.json');

// Set the banner content
const banner = ['/*!\n',
  ' * Start Bootstrap - <%= pkg.title %> v<%= pkg.version %> (<%= pkg.homepage %>)\n',
  ' * Copyright 2013-' + (new Date()).getFullYear(), ' <%= pkg.author %>\n',
  ' * Licensed under <%= pkg.license %> (https://github.com/BlackrockDigital/<%= pkg.name %>/blob/master/LICENSE)\n',
  ' */\n',
  '\n'
].join('');

// BrowserSync
function browserSync(done) {
  browsersync.init({
    server: {
      baseDir: "./"
    },
    port: 3000
  });
  done();
}

// BrowserSync reload
function browserSyncReload(done) {
  browsersync.reload();
  done();
}

// Clean vendor
function clean() {
  return del(["./vendor/"]);
}

// Bring third party dependencies from node_modules into vendor directory
// (plain fs.cp instead of gulp streams + merge-stream, which is not compatible
// with gulp 5's streamx-based streams)
function modules() {
  const jqueryEasingDir = path.resolve('node_modules/jquery.easing');

  // jQuery Easing: only the top-level *.js files
  const copyJqueryEasing = (source) => {
    const resolved = path.resolve(source);
    return resolved === jqueryEasingDir ||
      (path.dirname(resolved) === jqueryEasingDir && resolved.endsWith('.js'));
  };

  return Promise.all([
    // Bootstrap
    fs.cp('node_modules/bootstrap/dist', 'vendor/bootstrap', { recursive: true }),
    // Font Awesome CSS
    fs.cp('node_modules/@fortawesome/fontawesome-free/css', 'vendor/fontawesome-free/css', { recursive: true }),
    // Font Awesome Webfonts
    fs.cp('node_modules/@fortawesome/fontawesome-free/webfonts', 'vendor/fontawesome-free/webfonts', { recursive: true }),
    // jQuery Easing
    fs.cp('node_modules/jquery.easing', 'vendor/jquery-easing', {
      recursive: true,
      filter: copyJqueryEasing,
    }),
    // jQuery (core.js is not a browser build)
    fs.cp('node_modules/jquery/dist', 'vendor/jquery', {
      recursive: true,
      filter: (source) => path.basename(source) !== 'core.js',
    }),
    // Simple Line Icons
    fs.cp('node_modules/simple-line-icons/fonts', 'vendor/simple-line-icons/fonts', { recursive: true }),
    fs.cp('node_modules/simple-line-icons/css', 'vendor/simple-line-icons/css', { recursive: true }),
  ]);
}

// CSS task
function css() {
  return gulp
    .src("./scss/**/*.scss")
    .pipe(plumber())
    .pipe(sass({
      style: "expanded",
      loadPaths: ["./node_modules"],
    }))
    .on("error", sass.logError)
    .pipe(autoprefixer({
      cascade: false
    }))
    .pipe(header(banner, {
      pkg: pkg
    }))
    .pipe(gulp.dest("./css"))
    .pipe(rename({
      suffix: ".min"
    }))
    .pipe(cleanCSS())
    .pipe(gulp.dest("./css"))
    .pipe(browsersync.stream());
}

// JS task
function js() {
  return gulp
    .src([
      './js/*.js',
      '!./js/*.min.js'
    ])
    .pipe(uglify())
    .pipe(header(banner, {
      pkg: pkg
    }))
    .pipe(rename({
      suffix: '.min'
    }))
    .pipe(gulp.dest('./js'))
    .pipe(browsersync.stream());
}

// Watch files
function watchFiles() {
  gulp.watch("./scss/**/*", css);
  gulp.watch(["./js/**/*", "!./js/**/*.min.js"], js);
  gulp.watch("./**/*.html", browserSyncReload);
}

// Define complex tasks
const vendor = gulp.series(clean, modules);
const build = gulp.series(vendor, gulp.parallel(css, js));
const watch = gulp.series(build, gulp.parallel(watchFiles, browserSync));

// Export tasks
exports.css = css;
exports.js = js;
exports.clean = clean;
exports.vendor = vendor;
exports.build = build;
exports.watch = watch;
exports.default = build;
