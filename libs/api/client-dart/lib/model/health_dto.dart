//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of api_client;

class HealthDto {
  /// Returns a new [HealthDto] instance.
  HealthDto({
    required this.status,
    required this.uptime,
  });

  HealthDtoStatusEnum status;

  /// Process uptime in seconds
  num uptime;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is HealthDto && other.status == status && other.uptime == uptime;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (status.hashCode) + (uptime.hashCode);

  @override
  String toString() => 'HealthDto[status=$status, uptime=$uptime]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};
    json[r'status'] = this.status;
    json[r'uptime'] = this.uptime;
    return json;
  }

  /// Returns a new [HealthDto] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static HealthDto? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'status'),
            'Required key "HealthDto[status]" is missing from JSON.');
        assert(json[r'status'] != null,
            'Required key "HealthDto[status]" has a null value in JSON.');
        assert(json.containsKey(r'uptime'),
            'Required key "HealthDto[uptime]" is missing from JSON.');
        assert(json[r'uptime'] != null,
            'Required key "HealthDto[uptime]" has a null value in JSON.');
        return true;
      }());

      return HealthDto(
        status: HealthDtoStatusEnum.fromJson(json[r'status'])!,
        uptime: num.parse('${json[r'uptime']}'),
      );
    }
    return null;
  }

  static List<HealthDto> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <HealthDto>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = HealthDto.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, HealthDto> mapFromJson(dynamic json) {
    final map = <String, HealthDto>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = HealthDto.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of HealthDto-objects as value to a dart map
  static Map<String, List<HealthDto>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<HealthDto>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = HealthDto.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'status',
    'uptime',
  };
}

enum HealthDtoStatusEnum {
  ok._(r'ok'),
  ;

  /// Instantiate a new enum with the provided value.
  const HealthDtoStatusEnum._(this._value);

  /// The underlying value of this enum member.
  final String _value;

  @override
  String toString() => _value;

  /// Encodes this enum as a value suitable for JSON.
  String toJson() => _value;

  /// Returns the instance of [HealthDtoStatusEnum] that was successfully decoded
  /// from the passed [value] on success, null otherwise.
  static HealthDtoStatusEnum? fromJson(dynamic value) =>
      HealthDtoStatusEnumTypeTransformer().decode(value);

  /// Returns a [List] containing instances of [HealthDtoStatusEnum]
  /// that were successfully decoded from the passed [JSON][json].
  static List<HealthDtoStatusEnum> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <HealthDtoStatusEnum>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = HealthDtoStatusEnum.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }
}

/// Transformation class that can [encode] an instance of [HealthDtoStatusEnum] to String,
/// and [decode] dynamic data back to [HealthDtoStatusEnum].
class HealthDtoStatusEnumTypeTransformer {
  factory HealthDtoStatusEnumTypeTransformer() =>
      _instance ??= const HealthDtoStatusEnumTypeTransformer._();

  const HealthDtoStatusEnumTypeTransformer._();

  String encode(HealthDtoStatusEnum data) => data._value;

  /// Returns the instance of [HealthDtoStatusEnum] that was successfully decoded
  /// from the passed [data] value on success, null otherwise.
  ///
  /// If [allowNull] is true and the [dynamic value][data] cannot be decoded successfully,
  /// then null is returned. However, if [allowNull] is false and the [dynamic value][data]
  /// cannot be decoded successfully, then an [UnimplementedError] is thrown.
  ///
  /// The [allowNull] is very handy when an API changes and a new enum value is added or removed,
  /// and users are still using an old app with the old code.
  HealthDtoStatusEnum? decode(dynamic data, {bool allowNull = true}) {
    if (data is HealthDtoStatusEnum) {
      return data;
    }
    if (data != null) {
      switch (data) {
        case r'ok':
          return HealthDtoStatusEnum.ok;
        default:
          if (!allowNull) {
            throw ArgumentError('Unknown enum value to decode: $data');
          }
      }
    }
    return null;
  }

  /// The singleton instance of this transformer.
  static HealthDtoStatusEnumTypeTransformer? _instance;
}
