cmake_minimum_required(VERSION 3.20)
project(xedo_cpp VERSION 1.0.0 LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

add_library(xedo_core STATIC
  src/dsp_engine.cpp
  src/library_db.cpp
  src/player_core.cpp
)

target_include_directories(xedo_core PUBLIC ${CMAKE_CURRENT_SOURCE_DIR}/include)
target_compile_features(xedo_core PUBLIC cxx_std_20)

if(MSVC)
  target_compile_options(xedo_core PRIVATE /W4)
else()
  target_compile_options(xedo_core PRIVATE -Wall -Wextra -Wpedantic)
endif()

if(ANDROID)
  find_library(log-lib log)
  add_library(xedo_native SHARED src/android_jni.cpp)
  target_link_libraries(xedo_native PRIVATE xedo_core ${log-lib})
  target_compile_features(xedo_native PRIVATE cxx_std_20)
else()
  add_executable(xedo src/main.cpp)
  target_link_libraries(xedo PRIVATE xedo_core)

  enable_testing()
  add_executable(xedo_tests tests/test_xedo.cpp)
  target_link_libraries(xedo_tests PRIVATE xedo_core)
  add_test(NAME xedo_unit_tests COMMAND xedo_tests)
endif()
